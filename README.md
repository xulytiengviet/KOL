# Trit Lab 3.0

Tải [index.html](https://github.com/xulytiengviet/KOL/raw/refs/heads/main/index.html) rồi mở bằng Chrome hoặc Edge hiện đại. Trang chứa luôn bộ đọc, Web Worker và 7-Zip WebAssembly. Tệp được xử lý trên máy. Chọn đúng thẻ, mở tệp và nhấn **Nén và kiểm tra**. Nhấn số byte để lưu gói. Dùng **Giải nén** để mở lại các gói Trit Lab. Tệp ZIP và 7z dùng tên nội bộ `data` và có thể mở bằng 7-Zip.

## Kết quả thực đo

Đơn vị byte, tính cả gói. Cả 25 tổ hợp tệp và bộ mã đều giải đúng từng byte. [CSV](results.csv) và [JSON](results.json) có SHA-256 đầu vào và phương án V3 đã chọn.

| Mẫu | Gốc | V1 | V2 | V3 | ZIP | 7-Zip |
|---|---:|---:|---:|---:|---:|---:|
| Văn bản Việt | 6.732 | 5.183 | 4.585 | 3.176 | 3.150 | **3.097** |
| Lời nói Việt | 1.073.084 | 1.052.450 | 645.715 | **491.999** | 796.203 | 626.923 |
| JPEG | 61.306 | 61.327 | 61.327 | **61.167** | 61.349 | 61.415 |
| BMP từ cùng JPEG | 921.654 | 790.228 | 673.760 | **416.421** | 590.013 | 512.417 |
| Số liệu CSV | 3.211 | 2.468 | 2.026 | 1.186 | 1.270 | **1.099** |

V3 dùng DEFLATE trong cả năm phương án thắng nội bộ. Bản ghi âm dùng sai phân bậc hai cho PCM16, BMP dùng chênh lệch màu và sai phân bước ba. Text, JPEG và CSV dùng DEFLATE trực tiếp. Có thể tắt DEFLATE của V3 để thử riêng các phương án TRI2 và lưu nguyên. Hai định dạng ảnh cùng nguồn. Mẫu nhỏ và đã được dùng khi tinh chỉnh nên không đại diện cho hiệu quả tổng quát.

## Tái lập

Dùng Node.js 22 trở lên. Bản đo dùng Node.js 24.24.0. Từ thư mục dự án chạy

```sh
npm ci --ignore-scripts
npm test
npm run build
npm run stress
node bench.cjs duong-dan/van-ban.txt duong-dan/ghi-am.wav duong-dan/anh.jpg duong-dan/so.csv
```

`npm run build` tạo lại index.html từ page.html, ui.js, worker.js, bộ mã, results.json và 7z-wasm 1.2.0. Bản HTML có sẵn chạy độc lập không cần cài npm. Chế độ dòng lệnh với đường dẫn riêng ghi results.local.csv. Tệp .txt, .csv, .md, .json và .tsv được thử thêm CVNSS. Chọn tệp thay vì dán vào ô để giữ nguyên dấu xuống dòng và BOM. Kích thước DEFLATE có thể khác theo môi trường.

Để chạy đúng bộ mẫu, đặt các tệp sau trong thư mục samples rồi chạy `npm run bench`. Lệnh này cũng cập nhật results.json. Dùng `npm run build` để cập nhật giao diện sau khi kiểm tra kết quả. Không đưa đầu vào riêng tư lên Git.

- text.txt trích bằng `pdftotext Chung-minh-KOLM.pdf samples/text.txt` với Poppler 25.03.0. Tài liệu riêng không phát hành trong kho.
- voice.wav là [sample_001.wav](https://github.com/thivux/phoasr/blob/main/examples/demo_vi/audio/sample_001.wav) từ [PhoASR](https://github.com/thivux/phoasr/tree/main/examples/demo_vi). WAV PCM16 mono 44.100 Hz, 12,17 giây. Git blob 3bafd3bbf58b47b23ffc0f3b3ee6465418647aee.
- grace_hopper.jpg và msft.csv lấy từ thư mục mpl-data/sample_data của Matplotlib. Dùng `ffmpeg -i samples/grace_hopper.jpg samples/photo.bmp` với FFmpeg 7.1.6. Kiểm tra SHA-256 vì các bản phân phối có thể khác nhau.

ZIP và 7z dùng cùng 7-Zip 24.09, mức 5, một luồng, bỏ thời gian sửa đổi, lần lượt là Deflate và LZMA2. Dùng giải nén thật và so byte. Dung lượng bộ đọc dùng chung được loại khỏi mọi kết quả.

## Cấu trúc và giới hạn

- CVNSS.js giữ nguyên mã nhận được, hệ chữ CVNSS4.0 với phần mềm chuyển đổi 5.1.0-embed. core.js và balanced.js giữ nguyên V1 và V2, giới hạn 4 MiB. Vượt ngưỡng này, hai cột cũ được bỏ qua.
- tri3.js dùng bộ mã cân bằng −1, 0, +1 và ba vòng 81, 6.561, 59.049 byte của V2 làm một phương án. Mỗi khối tối đa 2 MiB. Chuỗi UTF-8 bị cắt giữa ký tự sẽ tự bỏ qua CVNSS ở khối đó. V3 luôn có phương án lưu nguyên.
- Tệp .tri3 có đầu TLB3, chiều dài gốc và CRC-32 toàn tệp, mỗi trường 4 byte. Mỗi khối gồm độ dài bản ghi 4 byte, đầu TRI3 21 byte và dữ liệu. Các số nhiều byte trong đầu gói lưu theo thứ tự lớn trước. Mã 0–7 dùng quy ước TRI2. Mã 8–14 được liệt kê trong ops3. Khôi phục từng khối, kiểm tra chiều dài, CRC-32 và từ chối phần thừa. CRC-32 không xác thực người gửi.
- [Thử giới hạn](stress-result.json) trên Node.js dùng một khối giả ngẫu nhiên 1.000.000 byte lặp 100 lần. V3 khôi phục đúng 100.000.000 byte qua 48 khối, tạo gói 100.001.212 byte và từ chối 100.000.001 byte. Đây là phép thử dung lượng riêng. Tốc độ tùy máy. ZIP và 7-Zip giữ cả tệp trong bộ nhớ, có thể bỏ chọn trên máy ít RAM.

## Thành phần bên thứ ba

CVNSS.js ghi giấy phép MIT. [7z-wasm](https://github.com/use-strict/7z-wasm) 1.2.0 dùng [7-Zip 24.09](https://www.7-zip.org/) của Igor Pavlov theo LGPL và điều khoản unRAR. Nội dung giấy phép được nhúng trong index.html. Có thể thay thư viện và dựng lại bằng npm run build. Không sử dụng mã giải nén unRAR để tạo trình nén tương thích RAR.
