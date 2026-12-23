export const AUDIO_CONFIG = {
  roarSrc: '/audio/tiger-roar.mp3',
  thunderSrcs: [
    '/audio/thunder-crack-1.mp3',
    '/audio/thunder-crack-2.mp3',
    '/audio/thunder-strike-center.mp3',
  ],
  thunderVolumes: [0.48, 0.52, 0.62],
  roarVolume: 0.78,
  defaultVolume: 0.55,
};

export const DOJO_INFO = {
  name: 'Võ Quán',
  shortTag: 'Võ Thực Chiến',
  phone: '0908 668 329',
  email: 'lienhe@hoquyendao.vn',
  address: 'Chưa biết',
  hours: [
    { day: 'Thứ 2, Thứ 4, Thứ 6', slot: '18:00 – 19:30', level: 'Lớp Căn Bản & Tự Vệ' },
    { day: 'Thứ 2, Thứ 4, Thứ 6', slot: '19:45 – 21:15', level: 'Lớp Hổ Quyền Nâng Cao' },
    { day: 'Thứ 3, Thứ 5, Thứ 7', slot: '18:30 – 20:00', level: 'Lớp Đối Luyện & Thể Lực' },
    { day: 'Chủ Nhật', slot: '07:30 – 09:30', level: 'Rèn Hơi Thở & Nội Công' },
  ],
  socials: [
    { label: 'Facebook Võ Đường', href: '#contact' },
    { label: 'YouTube Kỹ Thuật', href: '#training' },
    { label: 'Zalo Tư Vấn Nhanh', href: '#contact' },
  ],
};

export const TRAINING_VIDEOS = [
  {
    id: 'ho-hinh-quyen',
    number: '01',
    category: 'Quyền pháp',
    level: 'Nhập môn',
    duration: '04:18',
    summary: 'Thiết lập tấn pháp vững chắc, cách nén lực từ hông lên vai và tạo thế trảo tay chuẩn xác theo đúng nhịp thở trầm.',
    poster: '/assets/video-1.jpg',
    videoSrc: '/videos/training-1.mp4',
  },
  {
    id: 'cuoc-phap-lien-hoan',
    number: '02',
    title: 'Cước Pháp Liên Hoàn',
    category: 'Cước pháp',
    level: 'Trung cấp',
    duration: '03:52',
    summary: 'Xoay trục hông bộc phát lực đá vòng cầu tầm cao, giữ thăng bằng khi thu chân về thế thủ trong không gian hẹp.',
    poster: '/assets/video-2.jpg',
    videoSrc: '/videos/training-2.mp4',
  },
  {
    id: 'doi-luyen-phan-don',
    number: '03',
    title: 'Đối Luyện Phản Đòn',
    category: 'Thực chiến',
    level: 'Trung cấp',
    duration: '05:06',
    summary: 'Bài tập gạt đòn trực diện và bước chéo áp sát phản công có kiểm soát cùng bạn tập để rèn phản xạ bình tĩnh.',
    poster: '/assets/video-3.jpg',
    videoSrc: '/videos/training-3.mp4',
  },
  {
    id: 'tu-ve-can-chien',
    number: '04',
    title: 'Tự Vệ & Khóa Khớp Cận Chiến',
    category: 'Tự vệ',
    level: 'Cơ bản',
    duration: '03:35',
    summary: 'Thoát nắm cổ tay, bẻ hướng lực đối phương và đưa tình huống về thế kiểm soát an toàn mà không cần cậy sức thô.',
    poster: '/assets/video-5.jpg',
    videoSrc: '/videos/training-4.mp4',
  },
];
