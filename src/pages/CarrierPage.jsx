import { useCallback, useEffect, useMemo, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { carrierApi } from '../api/carrierApi'
import { emptyCarrierForm } from '../constants/forms'
import { carrierToForm } from '../utils/carrier'
import { getErrorMessage } from '../utils/apiError'
import { uniqueOrderValues, orderStatusLabel, methodLabel } from '../utils/orders'
import { formatMoney } from '../utils/money'
import { useGhnLocations } from '../hooks/useGhnLocations'

function CarrierPage() {
  const [profile, setProfile] = useState(null)
  const [profileForm, setProfileForm] = useState(emptyCarrierForm)
  const [shipments, setShipments] = useState([])
  const [shipmentStatusFilter, setShipmentStatusFilter] = useState('')
  const [status, setStatus] = useState('')
  const [statusError, setStatusError] = useState(false)
  const { provinces: carrierProvinces, districts: carrierDistricts } = useGhnLocations(profileForm.provinceId)
  const filteredShipments = useMemo(
    () => shipments.filter((shipment) => !shipmentStatusFilter || shipment.shippingStatus === shipmentStatusFilter),
    [shipmentStatusFilter, shipments],
  )
  const carrierShipmentStatuses = useMemo(() => uniqueOrderValues(shipments, 'shippingStatus'), [shipments])

  const loadProfile = useCallback(async () => {
    const data = await carrierApi.getProfile()
    setProfile(data)
    setProfileForm(carrierToForm(data))
  }, [])

  const loadShipments = useCallback(async () => {
    try {
      const [profileResult, shipmentResult] = await Promise.allSettled([
        loadProfile(),
        carrierApi.getMyShipments(),
      ])
      if (shipmentResult.status === 'fulfilled') {
        setShipments(shipmentResult.value)
      } else {
        setShipments([])
      }
      if (profileResult.status === 'rejected' || shipmentResult.status === 'rejected') {
        throw profileResult.reason ?? shipmentResult.reason
      }
      setStatus('')
      setStatusError(false)
    } catch (error) {
      setShipments([])
      setStatus(getErrorMessage(error))
      setStatusError(true)
    }
  }, [loadProfile])

  async function saveProfile(event) {
    event.preventDefault()
    try {
      const updated = await carrierApi.updateProfile({
        ...profileForm,
        userId: profile?.userId ?? null,
        provinceId: profileForm.provinceId === '' ? null : Number(profileForm.provinceId),
        districtId: profileForm.districtId === '' ? null : Number(profileForm.districtId),
        maxActiveOrders: Number(profileForm.maxActiveOrders),
      })
      setProfile(updated)
      setProfileForm(carrierToForm(updated))
      setStatus('Đã cập nhật hồ sơ vận chuyển.')
      setStatusError(false)
    } catch (error) {
      setStatus(getErrorMessage(error))
      setStatusError(true)
    }
  }

  async function updateShipmentAction(action, successMessage) {
    try {
      await action()
      await loadShipments()
      setStatus(successMessage)
      setStatusError(false)
    } catch (error) {
      setStatus(getErrorMessage(error))
      setStatusError(true)
    }
  }

  useEffect(() => {
    queueMicrotask(loadShipments)
  }, [loadShipments])

  return (
    <section className="two-column">
      <div className="panel">
        <div className="panel-heading">
          <h2>Hồ sơ vận chuyển</h2>
          <span>{profile?.active === false ? 'Ngưng hoạt động' : 'Đang hoạt động'}</span>
        </div>
        {status && <p className={statusError ? 'danger-text' : 'success-text'}>{status}</p>}
        <form className="form-grid" onSubmit={saveProfile}>
          <input value={profileForm.name} onChange={(event) => setProfileForm((current) => ({ ...current, name: event.target.value }))} placeholder="Tên hiển thị đơn vị vận chuyển" required />
          <input value={profileForm.phone} onChange={(event) => setProfileForm((current) => ({ ...current, phone: event.target.value }))} placeholder="SĐT đơn vị vận chuyển" required />
          <select
            value={profileForm.provinceId}
            onChange={(event) => {
              const province = carrierProvinces.find((item) => String(item.ProvinceID) === event.target.value)
              setProfileForm((current) => ({
                ...current,
                provinceId: event.target.value,
                provinceName: province?.ProvinceName ?? '',
                districtId: '',
                districtName: '',
              }))
            }}
          >
            <option value="">Tỉnh/Thành</option>
            {carrierProvinces.map((item) => (
              <option key={item.ProvinceID} value={item.ProvinceID}>{item.ProvinceName}</option>
            ))}
          </select>
          <select
            value={profileForm.districtId}
            onChange={(event) => {
              const district = carrierDistricts.find((item) => String(item.DistrictID) === event.target.value)
              setProfileForm((current) => ({
                ...current,
                districtId: event.target.value,
                districtName: district?.DistrictName ?? '',
              }))
            }}
          >
            <option value="">Quận/Huyện</option>
            {carrierDistricts.map((item) => (
              <option key={item.DistrictID} value={item.DistrictID}>{item.DistrictName}</option>
            ))}
          </select>
          <input type="number" min="1" value={profileForm.maxActiveOrders} onChange={(event) => setProfileForm((current) => ({ ...current, maxActiveOrders: event.target.value }))} placeholder="Số đơn xử lý tối đa" required />
          <button className="secondary-button" type="submit">Lưu hồ sơ</button>
        </form>
      </div>
      <div className="panel">
        <div className="panel-heading">
          <h2>Đơn cần giao</h2>
          <div className="inline-actions">
            <select value={shipmentStatusFilter} onChange={(event) => setShipmentStatusFilter(event.target.value)}>
              <option value="">Tất cả trạng thái</option>
              {carrierShipmentStatuses.map((item) => (
                <option key={item} value={item}>{orderStatusLabel(item)}</option>
              ))}
            </select>
            <button className="secondary-button" type="button" onClick={loadShipments}>
              <RefreshCw size={16} />
              Tải lại
            </button>
          </div>
        </div>
        <div className="table-list">
          {filteredShipments.length === 0 && <p className="empty-state">Không có đơn nào khớp bộ lọc này.</p>}
          {filteredShipments.map((shipment) => (
            <article className="order-card carrier-shipment-card" key={shipment.assignmentId}>
              <div>
                <h3>{shipment.orderId}</h3>
                <p>{shipment.receiverName || 'Không có'} - {shipment.receiverPhone || 'Không có'}</p>
                <p>{shipment.shippingAddress || 'Chưa có địa chỉ giao hàng'}</p>
                {shipment.orderNote && <p>Ghi chú: {shipment.orderNote}</p>}
              </div>
              <div>
                <span className="status-pill is-active">{orderStatusLabel(shipment.shippingStatus)}</span>
                <p>{shipment.assignmentStatus} - {shipment.provider}</p>
              </div>
              <div>
                <strong>{formatMoney(shipment.totalAmount)}</strong>
                <p>{shipment.paymentMethod ? methodLabel(shipment.paymentMethod) : 'Không có'} / {shipment.paymentStatus || 'Không có'}</p>
                <p className={shipment.codRequired ? 'danger-text' : 'success-text'}>
                  {shipment.codRequired ? `Thu hộ ${formatMoney(shipment.collectAmount)}` : 'Không thu tiền mặt'}
                </p>
              </div>
              <div>
                <p>Phí giao {formatMoney(shipment.shipmentShippingFee ?? shipment.orderShippingFee)}</p>
                <p>{new Date(shipment.orderCreatedAt).toLocaleString('vi-VN')}</p>
                {shipment.orderStatus === 'READY_FOR_PICKUP' && shipment.shippingStatus === 'READY_FOR_PICKUP' && shipment.assignmentStatus === 'ASSIGNED' && (
                  <button
                    className="secondary-button"
                    type="button"
                    onClick={() => updateShipmentAction(() => carrierApi.markPickedUp(shipment.assignmentId), 'Đã lấy hàng.')}
                  >
                    Lấy hàng
                  </button>
                )}
                {shipment.orderStatus === 'READY_FOR_PICKUP' && shipment.shippingStatus === 'READY_FOR_PICKUP' && shipment.assignmentStatus === 'ACCEPTED' && (
                  <button
                    className="secondary-button"
                    type="button"
                    onClick={() => updateShipmentAction(() => carrierApi.markDelivered(shipment.assignmentId), 'Đơn đang được giao.')}
                  >
                    Giao hàng
                  </button>
                )}
                {shipment.orderStatus === 'SHIPPING' && shipment.shippingStatus === 'SHIPPING' && shipment.assignmentStatus === 'ACCEPTED' && (
                  <button
                    className="secondary-button"
                    type="button"
                    onClick={() => updateShipmentAction(() => carrierApi.markCompleted(shipment.assignmentId), 'Đã hoàn tất giao hàng.')}
                  >
                    Hoàn tất
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

export default CarrierPage
