import { useAuth } from '../../hooks/useAuth'

function PhoneVerificationCard() {
  const { authUser, canBypassPhoneVerification, phoneOtpForm, setPhoneOtpForm, sendPhoneOtp, verifyPhoneOtp } = useAuth()

  return (
    <div className="phone-verification-card">
      <div className="panel-heading">
        <h3>Xác thực số điện thoại</h3>
        <span className={authUser?.phoneVerified ? 'status-pill is-success' : 'status-pill is-pending'}>
          {authUser?.phoneVerified ? 'Đã xác thực' : 'Bắt buộc'}
        </span>
      </div>
      <input
        disabled={authUser?.phoneVerified}
        value={phoneOtpForm.phone}
        onChange={(event) => setPhoneOtpForm((current) => ({ ...current, phone: event.target.value }))}
        placeholder="Số điện thoại"
      />
      {!authUser?.phoneVerified && (
        <>
          <button className="secondary-button" disabled={!phoneOtpForm.phone.trim()} type="button" onClick={sendPhoneOtp}>
            Gửi mã OTP
          </button>
          <input
            inputMode="numeric"
            maxLength={6}
            value={phoneOtpForm.otp}
            onChange={(event) => setPhoneOtpForm((current) => ({ ...current, otp: event.target.value }))}
            placeholder="Mã OTP trong email"
          />
          <button
            className="secondary-button"
            disabled={!phoneOtpForm.phone.trim() || phoneOtpForm.otp.trim().length !== 6}
            type="button"
            onClick={verifyPhoneOtp}
          >
            Xác thực số điện thoại
          </button>
        </>
      )}
      {canBypassPhoneVerification && <p className="success-text">Đã bật chế độ bỏ qua xác thực khi thanh toán cho admin/nhân viên.</p>}
    </div>
  )
}

export default PhoneVerificationCard
