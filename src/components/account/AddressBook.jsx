import { Home, MapPin, Trash2 } from 'lucide-react'
import { useAddresses } from '../../hooks/useAddresses'
import { useAuth } from '../../hooks/useAuth'
import { useGhnLocations } from '../../hooks/useGhnLocations'
import {
  districtIdOf,
  districtNameOf,
  provinceIdOf,
  provinceNameOf,
  wardCodeOf,
  wardNameOf,
} from '../../utils/ghn'

function AddressBook() {
  const { authenticated } = useAuth()
  const { addresses, addressForm, setAddressForm, saveAddress, setDefaultAddress, deleteAddress } = useAddresses()
  const { provinces, districts, wards } = useGhnLocations(addressForm.provinceId, addressForm.districtId)

  function handleSaveAddress(event) {
    const province = provinces.find((item) => String(provinceIdOf(item)) === String(addressForm.provinceId))
    const district = districts.find((item) => String(districtIdOf(item)) === String(addressForm.districtId))
    const ward = wards.find((item) => String(wardCodeOf(item)) === String(addressForm.wardCode))

    saveAddress(event, {
      ...addressForm,
      provinceName: provinceNameOf(province) || addressForm.provinceName,
      districtName: districtNameOf(district) || addressForm.districtName,
      wardName: wardNameOf(ward) || addressForm.wardName,
    })
  }

  return (
    <div className="panel">
      <div className="panel-heading">
        <h2>Địa chỉ</h2>
        <span>{addresses.length}</span>
      </div>
      <form className="form-grid address-grid" onSubmit={handleSaveAddress}>
        <input
          value={addressForm.receiverName}
          onChange={(event) => setAddressForm((current) => ({ ...current, receiverName: event.target.value }))}
          placeholder="Tên người nhận"
          required
        />
        <input
          value={addressForm.receiverPhone}
          onChange={(event) => setAddressForm((current) => ({ ...current, receiverPhone: event.target.value }))}
          placeholder="Số điện thoại, vd 0901234567"
          required
        />
        <select
          value={addressForm.provinceId}
          onChange={(event) => {
            const province = provinces.find((item) => String(provinceIdOf(item)) === event.target.value)
            setAddressForm((current) => ({
              ...current,
              provinceId: provinceIdOf(province),
              provinceName: provinceNameOf(province),
              districtId: '',
              districtName: '',
              wardCode: '',
              wardName: '',
            }))
          }}
          required
        >
          <option value="">Tỉnh/Thành</option>
          {provinces.map((item) => (
            <option key={provinceIdOf(item)} value={provinceIdOf(item)}>{provinceNameOf(item)}</option>
          ))}
        </select>
        <select
          value={addressForm.districtId}
          onChange={(event) => {
            const district = districts.find((item) => String(districtIdOf(item)) === event.target.value)
            setAddressForm((current) => ({
              ...current,
              districtId: districtIdOf(district),
              districtName: districtNameOf(district),
              wardCode: '',
              wardName: '',
            }))
          }}
          required
        >
          <option value="">Quận/Huyện</option>
          {districts.map((item) => (
            <option key={districtIdOf(item)} value={districtIdOf(item)}>{districtNameOf(item)}</option>
          ))}
        </select>
        <select
          value={addressForm.wardCode}
          onChange={(event) => {
            const ward = wards.find((item) => String(wardCodeOf(item)) === event.target.value)
            setAddressForm((current) => ({
              ...current,
              wardCode: wardCodeOf(ward),
              wardName: wardNameOf(ward),
            }))
          }}
          required
        >
          <option value="">Phường/Xã</option>
          {wards.map((item) => (
            <option key={wardCodeOf(item)} value={wardCodeOf(item)}>{wardNameOf(item)}</option>
          ))}
        </select>
        <input
          className="full-span"
          value={addressForm.detailAddress}
          onChange={(event) => setAddressForm((current) => ({ ...current, detailAddress: event.target.value }))}
          placeholder="Địa chỉ chi tiết"
          required
        />
        <button className="primary-button full-span" type="submit" disabled={!authenticated}>
          <MapPin size={18} />
          Lưu địa chỉ
        </button>
      </form>
      <div className="compact-list">
        {addresses.map((item) => (
          <article className="compact-item" key={item.id}>
            <Home size={18} />
            <div>
              <h3>
                {item.receiverName} {item.defaultAddress && <span>Mặc định</span>}
              </h3>
              <p>
                {item.receiverPhone} · {item.detailAddress}, {item.wardName}, {item.districtName}, {item.provinceName}
              </p>
            </div>
            <button type="button" className="secondary-button" onClick={() => setDefaultAddress(item.id)}>
              Mặc định
            </button>
            <button type="button" className="icon-button" onClick={() => deleteAddress(item.id)}>
              <Trash2 size={16} />
            </button>
          </article>
        ))}
      </div>
    </div>
  )
}

export default AddressBook
