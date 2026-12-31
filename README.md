# Trit Lab 3.1

[Chạy trực tiếp](https://xulytiengviet.github.io/KOL/) · [Cách mã hóa trit](ternary.js) · [Định dạng khối](tri3.js)

Tải [index.html](https://github.com/xulytiengviet/KOL/raw/refs/heads/main/index.html) rồi mở bằng Chrome hoặc Edge hiện đại. Trang chứa luôn bộ đọc, Web Worker và 7-Zip WebAssembly. Tệp được xử lý trên máy. Chọn đúng thẻ, mở tệp và nhấn **Nén và kiểm tra**. Nhấn số byte để lưu gói. Dùng **Giải nén** để mở lại các gói Trit Lab. Tệp ZIP và 7z dùng tên nội bộ `data` và có thể mở bằng 7-Zip.

## Kết quả thực đo

Đơn vị byte, tính cả gói. [CSV](results.csv) và [JSON](results.json) ghi SHA-256 đầu vào và phương án được chọn. Cột v3 là V3.1 tự chọn, v30 là hành vi cũ, noDeflate là V3.1 tắt DEFLATE. Cả 70 phép giải nén đều được so từng byte với bản gốc. Khi mở lại gói, nhấn **Đối chiếu với tệp gốc** để tìm byte đầu tiên sai khác.

| Mẫu | Gốc | V1 | V2 | V3.0 | V3.1 | V3.1 tắt DEFLATE | ZIP | 7-Zip |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| text.txt | 6.732 | 5.183 | 4.585 | 3.176 | 2.837 | 2.837 | 3.150 | 3.097 |
| voice.wav | 1.073.084 | 1.052.450 | 645.715 | 491.999 | 396.597 | 396.597 | 796.203 | 626.923 |
| grace_hopper.jpg | 61.306 | 61.327 | 61.327 | 61.167 | 61.167 | 61.343 | 61.349 | 61.415 |
| photo.bmp | 921.654 | 790.228 | 673.760 | 416.421 | 229.263 | 229.263 | 590.013 | 512.417 |
| msft.csv | 3.211 | 2.468 | 2.026 | 1.186 | 1.071 | 1.071 | 1.270 | 1.099 |
| transcript.txt | 2.888 | 2.324 | 2.102 | 1.436 | 1.200 | 1.200 | 1.462 | 1.485 |
| second.wav | 69.884 | 69.905 | 54.513 | 44.647 | 38.548 | 38.548 | 59.660 | 53.636 |
| flower.jpg | 142.987 | 143.008 | 143.008 | 135.838 | 135.838 | 143.024 | 135.927 | 135.698 |
| flower.bmp | 819.894 | 778.472 | 524.037 | 370.370 | 286.437 | 286.437 | 496.742 | 406.181 |
| Stocks.csv | 67.924 | 62.081 | 39.688 | 26.363 | 26.363 | 28.100 | 26.460 | 24.234 |

Năm hàng đầu là các mẫu dùng khi phát triển. Năm hàng sau được thử khi đã chọn tham số. Mỗi cặp JPEG/BMP cùng nguồn. V3.1 có 7 lần đứng đầu riêng, 1 lần đồng hạng với V3.0 và 2 lần thua 7-Zip. Trong 10 tệp, 7 tệp chọn mã số học tam phân, hai JPEG và Stocks.csv chọn DEFLATE. Tổng V3.1 là 1.179.321 byte, giảm 24,04% so với 1.552.603 byte của V3.0. Tổng này chịu ảnh hưởng lớn của hai ảnh BMP. Kết quả không chứng minh ưu thế trên mọi dữ liệu.

## Cơ chế V3.1

Mỗi giá trị có dấu được biểu diễn bằng trit −1, 0, +1. Với x nguyên, q = ⌊(x + 4)/9⌋ và r = x − 9q. Ta có −4 ≤ r ≤ 4. Hai trit thấp lưu chính xác r, các trit cao lưu q. Cặp này xác định duy nhất x. Không đặt phần dư bằng 0. V3.1 dùng mã số học theo xác suất ba ký hiệu thay cho cách ghi cố định 5 trit mỗi byte trong các chế độ mới.

- 15 và 19 dùng 6 trit mỗi byte có dấu, kết hợp thống kê từ 0–4 byte trước cùng các trit đã đọc. Chế độ 19 thử chuyển đổi CVNSS trước và chỉ nhận khi đảo đúng UTF-8.
- 16 dùng 11 trit cho sai phân bậc hai của từ 16 bit, modulo 65.536. Mức sai số gần đây chọn bộ đếm. Tệp WAV được xử lý nguyên byte, kể cả đầu tệp và byte lẻ.
- 17 trừ kênh xanh khỏi hai kênh còn lại rồi dự đoán từ trái, trên và chéo theo khoảng cách dòng BMP. Thao tác chạy trên dãy byte, kể cả phần đầu và đệm, nên có thể giảm hiệu quả ở biên. Không giải mã mất dữ liệu ảnh.
- 18 thử chuyển vị bảng đồng đều tách bởi dấu phẩy và LF. Không suy diễn kiểu số, ngày, dấu ngoặc kép. Chỉ dùng khi chuyển vị lần hai cho đúng từng byte.

Bộ ghi và bộ đọc cùng khởi tạo bộ đếm cho mỗi khối và cập nhật sau từng trit. Vì cùng biết tiền tố nên cả hai chọn cùng miền xác suất. Mô hình học trực tuyến trên máy, không cần LLM hay trọng số tải về. Bộ đọc 3.1 mở gói 1.0, 2.0, 3.0. Bộ đọc 3.0 không hiểu mã 15–19. Khi tắt DEFLATE vẫn có thể chọn lưu nguyên hoặc bộ sinh cấp số cộng. Chế độ tự chọn giữ ứng viên ngắn nhất đã giải đúng, không tìm tối ưu toàn cục.

Tham khảo về [dự đoán tín hiệu và sai số FLAC](https://www.rfc-editor.org/rfc/rfc9639.html), [biểu diễn khả nghịch và ngữ cảnh trong nén ảnh](https://arxiv.org/abs/2611.37312). Đây là triển khai JavaScript riêng, không tái lập mô hình hay số liệu trong các tài liệu trên.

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

Để chạy đúng bộ mẫu, đặt các tệp sau trong thư mục samples rồi chạy `npm run bench`. Lệnh này cũng cập nhật results.json. Sao chép results.local.csv thành results.csv khi thay bộ số liệu chính thức. Dùng `npm run build` để cập nhật giao diện sau khi kiểm tra kết quả. Không đưa đầu vào riêng tư lên Git.

- text.txt trích bằng `pdftotext Chung-minh-KOLM.pdf samples/text.txt` với Poppler 25.03.0. Tài liệu riêng không phát hành trong kho.
- voice.wav là [sample_001.wav](https://github.com/thivux/phoasr/blob/main/examples/demo_vi/audio/sample_001.wav) từ [PhoASR](https://github.com/thivux/phoasr/tree/main/examples/demo_vi). WAV PCM16 mono 44.100 Hz, 12,17 giây. Git blob 3bafd3bbf58b47b23ffc0f3b3ee6465418647aee.
- grace_hopper.jpg và msft.csv lấy từ thư mục mpl-data/sample_data của Matplotlib. Dùng `ffmpeg -i samples/grace_hopper.jpg samples/photo.bmp` với FFmpeg 7.1.6. Kiểm tra SHA-256 vì các bản phân phối có thể khác nhau.

- [sample_002.wav](https://github.com/thivux/phoasr/blob/main/examples/demo_vi/audio/sample_002.wav) lưu dưới tên second.wav. transcript.txt lấy từ [input_manifest.csv](https://github.com/thivux/phoasr/blob/main/examples/demo_vi/input_manifest.csv), bỏ dòng tiêu đề, bỏ hai trường đầu và trường cuối của từng dòng khi tách bằng dấu phẩy, ghép phần giữa lại bằng dấu phẩy, xuống dòng LF sau từng bản chép lời.
- flower.jpg từ sklearn/datasets/images. Tạo flower.bmp bằng cùng lệnh FFmpeg. Stocks.csv từ Matplotlib.

ZIP và 7z dùng cùng 7-Zip 24.09, mức 5, một luồng, bỏ thời gian sửa đổi, lần lượt là Deflate và LZMA2. Dùng giải nén thật và so byte. Dung lượng bộ đọc dùng chung được loại khỏi mọi kết quả.

## Cấu trúc và giới hạn

- CVNSS.js giữ nguyên mã nhận được, hệ chữ CVNSS4.0 với phần mềm chuyển đổi 5.1.0-embed. core.js và balanced.js giữ nguyên V1 và V2, giới hạn 4 MiB. Vượt ngưỡng này, hai cột cũ được bỏ qua.
- tri3.js dùng bộ mã cân bằng −1, 0, +1 và ba vòng 81, 6.561, 59.049 byte của V2 làm một phương án. Mỗi khối tối đa 2 MiB. Chuỗi UTF-8 bị cắt giữa ký tự sẽ tự bỏ qua CVNSS ở khối đó. V3 luôn có phương án lưu nguyên.
- Tệp .tri3 có đầu TLB3, chiều dài gốc và CRC-32 toàn tệp, mỗi trường 4 byte. Mỗi khối gồm độ dài bản ghi 4 byte, đầu TRI3 21 byte và dữ liệu. Các số nhiều byte trong đầu gói lưu theo thứ tự lớn trước. Mã 0–7 dùng quy ước TRI2. Mã 8–14 dùng DEFLATE. Mã 15–19 dùng ternary.js. Trường 32 bit tại vị trí 8 trong bản ghi là chiều dài trung gian cho văn bản, 0 cho PCM16 hoặc độ dài dòng cho ảnh. Khôi phục từng khối, kiểm tra chiều dài, CRC-32 và từ chối phần thừa. CRC-32 không xác thực người gửi.
- [Thử giới hạn](stress-result.json) trên Node.js dùng một khối giả ngẫu nhiên 1.000.000 byte lặp 100 lần. V3 khôi phục đúng 100.000.000 byte qua 48 khối, tạo gói 100.001.212 byte và từ chối 100.000.001 byte. Đây là phép thử dung lượng riêng. Tốc độ tùy máy. ZIP và 7-Zip giữ cả tệp trong bộ nhớ, có thể bỏ chọn trên máy ít RAM.

## Thành phần bên thứ ba

CVNSS.js ghi giấy phép MIT. [7z-wasm](https://github.com/use-strict/7z-wasm) 1.2.0 dùng [7-Zip 24.09](https://www.7-zip.org/) của Igor Pavlov theo LGPL và điều khoản unRAR. Nội dung giấy phép được nhúng trong index.html. Có thể thay thư viện và dựng lại bằng npm run build. Không sử dụng mã giải nén unRAR để tạo trình nén tương thích RAR.
