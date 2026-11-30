import { Link } from 'react-router-dom'
import { ROUTE_PATHS } from '../../../app/router/route-paths'
import { LegalPage } from '../components/LegalPage'
import type { LegalSection } from '../components/LegalPage'

const sections: LegalSection[] = [
  {
    id: 'dich-vu',
    title: 'Về dịch vụ',
    body: (
      <>
        <p>
          JobBeacon tổng hợp tin tuyển dụng công khai từ nhiều trang việc làm tại Việt Nam, giúp bạn tìm kiếm, lưu
          tin, nhận gợi ý và hỏi đáp với trợ lý AI.
        </p>
        <p>
          JobBeacon <strong>không phải nhà tuyển dụng</strong> và không nhận hồ sơ ứng tuyển. Nút "Ứng tuyển" mở
          tin gốc để bạn nộp hồ sơ trực tiếp tại trang nguồn.
        </p>
      </>
    ),
  },
  {
    id: 'tai-khoan',
    title: 'Tài khoản',
    body: (
      <ul>
        <li>Bạn chịu trách nhiệm giữ an toàn cho tài khoản và mật khẩu của mình.</li>
        <li>Thông tin bạn cung cấp (họ tên, CV, hồ sơ) phải là thông tin của chính bạn.</li>
        <li>
          JobBeacon có thể khoá tài khoản dùng để phá hoại hệ thống, thu thập dữ liệu hàng loạt hoặc vi phạm pháp
          luật.
        </li>
      </ul>
    ),
  },
  {
    id: 'tin-tuyen-dung',
    title: 'Tin tuyển dụng',
    body: (
      <ul>
        <li>
          Nội dung tin (mô tả, lương, yêu cầu, phúc lợi) thuộc về nhà tuyển dụng và trang nguồn. Mỗi tin ghi rõ
          nguồn và dẫn về tin gốc.
        </li>
        <li>
          JobBeacon không xác minh từng tin và không bảo đảm tin còn tuyển, đúng mức lương hay đúng thông tin công
          ty. Hãy kiểm tra lại ở tin gốc trước khi ứng tuyển.
        </li>
        <li>
          Cảnh giác với tin yêu cầu đóng phí, đặt cọc hoặc cung cấp giấy tờ tuỳ thân trước khi phỏng vấn.
        </li>
      </ul>
    ),
  },
  {
    id: 'ai',
    title: 'Tính năng AI',
    body: (
      <ul>
        <li>
          JobBeacon Agent, điểm phù hợp với CV, câu hỏi phỏng vấn và góp ý CV được tạo tự động, có thể sai hoặc
          thiếu. Đây là gợi ý tham khảo, không phải tư vấn nghề nghiệp chuyên môn.
        </li>
        <li>Agent chỉ trả lời dựa trên dữ liệu tin tuyển dụng trong hệ thống và hồ sơ của bạn.</li>
        <li>Mỗi tài khoản có giới hạn số lượt dùng tính năng AI mỗi ngày.</li>
      </ul>
    ),
  },
  {
    id: 'su-dung',
    title: 'Quy định sử dụng',
    body: (
      <>
        <p>Khi dùng JobBeacon, bạn không được:</p>
        <ul>
          <li>Dùng công cụ tự động để thu thập dữ liệu hoặc gửi yêu cầu hàng loạt tới hệ thống.</li>
          <li>Tìm cách vượt qua xác thực, giới hạn lượt dùng hoặc truy cập dữ liệu của người khác.</li>
          <li>Dùng JobBeacon Agent để tạo nội dung vi phạm pháp luật hoặc không liên quan tới tìm việc.</li>
        </ul>
      </>
    ),
  },
  {
    id: 'trach-nhiem',
    title: 'Giới hạn trách nhiệm',
    body: (
      <p>
        JobBeacon được cung cấp theo hiện trạng. Chúng tôi không chịu trách nhiệm về quyết định tuyển dụng của nhà
        tuyển dụng, về nội dung của trang nguồn, hay về thiệt hại phát sinh từ việc dựa vào tin tuyển dụng hoặc gợi
        ý của AI.
      </p>
    ),
  },
  {
    id: 'du-lieu',
    title: 'Dữ liệu cá nhân',
    body: (
      <p>
        Cách JobBeacon thu thập, sử dụng và chia sẻ dữ liệu của bạn được mô tả trong{' '}
        <Link to={ROUTE_PATHS.PRIVACY}>Chính sách bảo mật</Link>.
      </p>
    ),
  },
  {
    id: 'thay-doi',
    title: 'Thay đổi điều khoản',
    body: (
      <p>
        Điều khoản có thể được cập nhật; ngày cập nhật ghi ở đầu trang. Tiếp tục dùng JobBeacon sau khi điều khoản
        thay đổi nghĩa là bạn đồng ý với bản mới.
      </p>
    ),
  },
]

export function TermsPage() {
  return (
    <LegalPage
      title="Điều khoản sử dụng"
      intro={<p>Khi tạo tài khoản hoặc sử dụng JobBeacon, bạn đồng ý với các điều khoản dưới đây.</p>}
      sections={sections}
    />
  )
}
