import { Link } from 'react-router-dom'
import { ROUTE_PATHS } from '../../../app/router/route-paths'
import { LegalPage } from '../components/LegalPage'
import type { LegalSection } from '../components/LegalPage'
import { LEGAL_CONTACT_EMAIL } from '../utils/legal'

const contact = LEGAL_CONTACT_EMAIL ? (
  <>
    email <a href={`mailto:${LEGAL_CONTACT_EMAIL}`}>{LEGAL_CONTACT_EMAIL}</a>
  </>
) : (
  'kênh hỗ trợ của JobBeacon'
)

const sections: LegalSection[] = [
  {
    id: 'du-lieu-thu-thap',
    title: 'Dữ liệu chúng tôi thu thập',
    body: (
      <>
        <h3>Tài khoản</h3>
        <ul>
          <li>Họ tên, email, ảnh đại diện và trạng thái xác minh email.</li>
          <li>
            Việc đăng nhập do Google Firebase Authentication xử lý. JobBeacon không lưu mật khẩu của bạn.
          </li>
        </ul>
        <h3>Hồ sơ và CV</h3>
        <ul>
          <li>
            Khi bạn tải CV (PDF), hệ thống trích xuất chức danh hiện tại, tóm tắt, kinh nghiệm làm việc, học vấn,
            kỹ năng và tổng số năm kinh nghiệm, rồi lưu các thông tin này vào hồ sơ.
          </li>
          <li>
            <strong>File PDF gốc không được lưu.</strong> Thông tin liên hệ trong CV (số điện thoại, email, địa
            chỉ) không được lưu vào hồ sơ.
          </li>
          <li>Thông tin bạn tự nhập hoặc tự sửa trong hồ sơ.</li>
          <li>Sở thích tìm việc: vị trí mong muốn, tỉnh/thành, hình thức làm việc, mức lương mong muốn.</li>
        </ul>
        <h3>Hoạt động trên JobBeacon</h3>
        <ul>
          <li>Việc làm đã lưu, tin bạn đã xem và lượt bấm nút ứng tuyển.</li>
          <li>
            Tin nhắn gửi cho JobBeacon Agent. Lịch sử hội thoại chỉ được giữ tạm trong phiên chat (tự xoá sau
            khoảng 30 phút không hoạt động, hoặc khi bạn xoá hội thoại).
          </li>
          <li>
            Thống kê kỹ thuật của mỗi lượt chat: công cụ agent đã dùng, bộ lọc tìm kiếm, số kết quả, model, số token
            và thời gian phản hồi. <strong>Nội dung tin nhắn không được lưu</strong> trong thống kê này.
          </li>
          <li>Thông báo trong hộp thư và lựa chọn nhận thông báo của bạn.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'muc-dich',
    title: 'Mục đích sử dụng',
    body: (
      <ul>
        <li>Tạo và quản lý tài khoản, xác thực khi bạn đăng nhập.</li>
        <li>Gợi ý việc làm phù hợp với CV, sở thích và hoạt động của bạn.</li>
        <li>Tính điểm phù hợp giữa CV và tin tuyển dụng, gợi ý câu hỏi phỏng vấn và góp ý CV.</li>
        <li>Trả lời câu hỏi qua JobBeacon Agent.</li>
        <li>Gửi thông báo trong ứng dụng và qua email theo lựa chọn của bạn.</li>
        <li>Thống kê tổng hợp để vận hành và cải thiện hệ thống. Thống kê này không dùng để quảng cáo.</li>
      </ul>
    ),
  },
  {
    id: 'ben-thu-ba',
    title: 'Bên thứ ba xử lý dữ liệu',
    body: (
      <>
        <p>JobBeacon không bán dữ liệu cá nhân. Một số dịch vụ bên ngoài xử lý dữ liệu thay cho chúng tôi:</p>
        <ul>
          <li>
            <strong>Google Firebase Authentication</strong>: đăng nhập bằng email/mật khẩu hoặc tài khoản Google.
          </li>
          <li>
            <strong>Dịch vụ AI</strong>: phân tích nội dung CV để trích xuất thông tin; tạo
            vector ngữ nghĩa từ hồ sơ và vị trí mong muốn để gợi ý việc làm; trả lời tin nhắn gửi cho JobBeacon
            Agent; tạo câu hỏi phỏng vấn và góp ý CV khi bạn yêu cầu.
          </li>
          <li>
            <strong>Dịch vụ gửi email</strong>: gửi email thông báo tới địa chỉ email của tài khoản.
          </li>
        </ul>
        <p>
          Máy chủ của các dịch vụ trên có thể đặt ngoài Việt Nam, nên dữ liệu gửi cho chúng có thể được chuyển ra
          nước ngoài để xử lý.
        </p>
      </>
    ),
  },
  {
    id: 'luu-tru',
    title: 'Lưu trữ và thời hạn',
    body: (
      <ul>
        <li>Hồ sơ, CV đã trích xuất và việc đã lưu được giữ tới khi bạn xoá hoặc yêu cầu xoá tài khoản.</li>
        <li>Lịch sử phiên chat tự xoá sau khoảng 30 phút không hoạt động.</li>
        <li>Thống kê kỹ thuật của các lượt chat tự xoá sau 180 ngày.</li>
        <li>
          Dữ liệu được lưu trên máy chủ của JobBeacon. Các dịch vụ nội bộ không mở ra internet; mọi yêu cầu đều đi
          qua cổng API có xác thực.
        </li>
      </ul>
    ),
  },
  {
    id: 'quyen',
    title: 'Quyền của bạn',
    body: (
      <>
        <ul>
          <li>
            Xem và sửa hồ sơ, sở thích tìm việc tại trang <Link to="/profile">Hồ sơ của tôi</Link>.
          </li>
          <li>Xoá CV đã trích xuất (nút "Xóa CV" trong hồ sơ) và xoá hội thoại với JobBeacon Agent.</li>
          <li>Bỏ lưu việc làm, tắt từng loại thông báo email trong phần cài đặt thông báo.</li>
          <li>
            Rút lại sự đồng ý, yêu cầu xoá tài khoản hoặc nhận bản sao dữ liệu của bạn: liên hệ qua {contact}.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: 'thay-doi',
    title: 'Thay đổi chính sách',
    body: (
      <p>
        Khi chính sách thay đổi, ngày cập nhật ở đầu trang sẽ được đổi. Thay đổi quan trọng sẽ được thông báo trong
        ứng dụng. Xem thêm <Link to={ROUTE_PATHS.TERMS}>Điều khoản sử dụng</Link>.
      </p>
    ),
  },
]

export function PrivacyPolicyPage() {
  return (
    <LegalPage
      title="Chính sách bảo mật"
      intro={
        <p>
          Trang này giải thích JobBeacon thu thập dữ liệu cá nhân nào, dùng để làm gì, chia sẻ với ai và bạn có những
          quyền gì đối với dữ liệu của mình.
        </p>
      }
      sections={sections}
    />
  )
}
