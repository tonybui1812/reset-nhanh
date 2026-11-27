// Interactive SVG comic strips (Vietnamese) with branching punchlines
window.COMIC_EPISODES = [
  {
    title: "Tập 1: 17h59 Thứ Sáu",
    panels: [
      {
        speaker: "Sếp (qua tin nhắn)",
        text: "\"Em ơi, còn 1 phút nữa tan làm nhưng anh có việc siêu gấp này nhẹ thôi...\"",
        svg: `
          <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
            <rect width="320" height="200" fill="#eef2ff"/>
            <rect x="24" y="135" width="272" height="50" rx="10" fill="#cbd5e1"/>
            <circle cx="110" cy="95" r="32" fill="#fde68a" stroke="#1e293b" stroke-width="3"/>
            <circle cx="100" cy="90" r="3.5" fill="#1e293b"/>
            <circle cx="120" cy="90" r="3.5" fill="#1e293b"/>
            <path d="M98 106 Q110 102 122 106" stroke="#1e293b" stroke-width="3" fill="none"/>
            <rect x="175" y="55" width="95" height="65" rx="12" fill="#1e293b"/>
            <text x="222" y="84" text-anchor="middle" fill="#38bdf8" font-size="14" font-weight="bold">17:59</text>
            <text x="222" y="105" text-anchor="middle" fill="#fb7185" font-size="11">Ting ting! 📩</text>
          </svg>`
      },
      {
        speaker: "Não bộ của bạn",
        text: "Ba lô đã đeo sẵn. Chân đã hướng ra thang máy. Tâm hồn đang ở quán trà sữa.",
        svg: `
          <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
            <rect width="320" height="200" fill="#fff7ed"/>
            <circle cx="155" cy="95" r="36" fill="#fde68a" stroke="#1e293b" stroke-width="3"/>
            <line x1="139" y1="88" x2="147" y2="92" stroke="#1e293b" stroke-width="3"/>
            <line x1="171" y1="88" x2="163" y2="92" stroke="#1e293b" stroke-width="3"/>
            <circle cx="155" cy="108" r="7" fill="#fb7185"/>
            <text x="240" y="55" font-size="24">🧋</text>
            <text x="55" y="58" font-size="22">💨</text>
          </svg>`
      },
      {
        speaker: "Chọn cách phản hồi:",
        text: "Bạn quyết định làm gì trong khoảnh khắc định mệnh này?",
        svg: `
          <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
            <rect width="320" height="200" fill="#f0fdf4"/>
            <circle cx="160" cy="100" r="38" fill="#fde68a" stroke="#1e293b" stroke-width="3"/>
            <text x="160" y="107" text-anchor="middle" font-size="24">🤔</text>
          </svg>`,
        choices: [
          {
            label: "A. Trả lời thật ngây thơ: \"Em đang trên xe rồi ạ!\"",
            replySpeaker: "Mèo Đồng Nghiệp",
            replyText: "Xuất sắc! Đóng máy, tắt Wi-Fi, thứ Hai tính tiếp. Bạn vừa cứu rỗi 48 tiếng cuối tuần!",
            replySvg: `
              <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
                <rect width="320" height="200" fill="#dcfce7"/>
                <circle cx="160" cy="100" r="38" fill="#fde68a" stroke="#1e293b" stroke-width="3"/>
                <rect x="132" y="84" width="22" height="12" rx="4" fill="#1e293b"/>
                <rect x="166" y="84" width="22" height="12" rx="4" fill="#1e293b"/>
                <line x1="154" y1="90" x2="166" y2="90" stroke="#1e293b" stroke-width="3"/>
                <path d="M144 114 Q160 126 176 114" stroke="#1e293b" stroke-width="3" fill="none"/>
                <text x="245" y="65" font-size="26">🛵</text>
              </svg>`
          },
          {
            label: "B. Làm giúp 5 phút rồi đòi bù ly trà sữa full topping",
            replySpeaker: "Sếp (bất ngờ)",
            replyText: "\"Ok chốt đơn luôn!\" — Đôi khi biến bực tức thành 1 ly trà sữa cũng không tệ lắm nhỉ.",
            replySvg: `
              <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
                <rect width="320" height="200" fill="#fef9c3"/>
                <circle cx="135" cy="102" r="35" fill="#fde68a" stroke="#1e293b" stroke-width="3"/>
                <path d="M122 108 Q135 120 148 108" stroke="#1e293b" stroke-width="3" fill="none"/>
                <circle cx="125" cy="94" r="3.5" fill="#1e293b"/>
                <circle cx="145" cy="94" r="3.5" fill="#1e293b"/>
                <text x="210" y="112" font-size="44">🧋</text>
              </svg>`
          }
        ]
      }
    ]
  },
  {
    title: "Tập 2: Cơn Bực Vô Cớ",
    panels: [
      {
        speaker: "Cục Đậu Buồn",
        text: "\"Hôm nay tự dưng chẳng có chuyện gì to tát, mà cái gì nhìn cũng thấy bực...\"",
        svg: `
          <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
            <rect width="320" height="200" fill="#f1f5f9"/>
            <path d="M125 140 Q115 70 160 65 Q205 70 195 140 Z" fill="#cbd5e1" stroke="#1e293b" stroke-width="3"/>
            <line x1="142" y1="95" x2="152" y2="100" stroke="#1e293b" stroke-width="3"/>
            <line x1="178" y1="95" x2="168" y2="100" stroke="#1e293b" stroke-width="3"/>
            <path d="M148 118 Q160 110 172 118" stroke="#1e293b" stroke-width="3" fill="none"/>
            <text x="160" y="46" text-anchor="middle" font-size="22">🌧️</text>
          </svg>`
      },
      {
        speaker: "Mèo Chanh Sả",
        text: "\"Khoan đã! Cho tui hỏi câu này quan trọng tầm cỡ vũ trụ: Hồi trưa bạn ăn cơm chưa?\"",
        svg: `
          <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
            <rect width="320" height="200" fill="#fef2f2"/>
            <polygon points="120,75 135,45 150,75" fill="#fb923c" stroke="#1e293b" stroke-width="3"/>
            <polygon points="170,75 185,45 200,75" fill="#fb923c" stroke="#1e293b" stroke-width="3"/>
            <circle cx="160" cy="105" r="40" fill="#fdba74" stroke="#1e293b" stroke-width="3"/>
            <circle cx="145" cy="98" r="4" fill="#1e293b"/>
            <circle cx="175" cy="98" r="4" fill="#1e293b"/>
            <text x="160" y="116" text-anchor="middle" font-size="16">ω</text>
          </svg>`
      },
      {
        speaker: "Cục Đậu (giật mình)",
        text: "\"Ờ... mới uống mỗi ly cà phê đá từ sáng tới giờ...\"",
        svg: `
          <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
            <rect width="320" height="200" fill="#fff7ed"/>
            <path d="M125 140 Q115 70 160 65 Q205 70 195 140 Z" fill="#fde68a" stroke="#1e293b" stroke-width="3"/>
            <circle cx="148" cy="98" r="4" fill="#1e293b"/>
            <circle cx="172" cy="98" r="4" fill="#1e293b"/>
            <ellipse cx="160" cy="116" rx="6" ry="8" fill="#1e293b"/>
            <text x="235" y="115" font-size="36">🍜</text>
          </svg>`
      },
      {
        speaker: "Mèo Chanh Sả (kết luận)",
        text: "\"Đấy! Không phải bạn yếu đuối đâu, là do đường huyết xuống thấp đó. Uống ngụm nước, ăn miếng bánh rồi cười cái coi!\"",
        svg: `
          <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
            <rect width="320" height="200" fill="#ecfdf5"/>
            <circle cx="160" cy="102" r="40" fill="#86efac" stroke="#1e293b" stroke-width="3"/>
            <path d="M140 94 Q146 86 152 94" stroke="#1e293b" stroke-width="3" fill="none"/>
            <path d="M168 94 Q174 86 180 94" stroke="#1e293b" stroke-width="3" fill="none"/>
            <path d="M142 112 Q160 128 178 112" stroke="#1e293b" stroke-width="3" fill="none"/>
            <text x="65" y="75" font-size="24">✨</text>
            <text x="240" y="75" font-size="24">🥐</text>
          </svg>`
      }
    ]
  },
  {
    title: "Tập 3: Quy Luật 5 Phút",
    panels: [
      {
        speaker: "Bác Rùa Chậm Rãi",
        text: "\"Này bạn trẻ, chuyện khiến bạn bực ngay lúc này... 5 ngày nữa liệu có còn quan trọng không?\"",
        svg: `
          <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
            <rect width="320" height="200" fill="#eff6ff"/>
            <ellipse cx="155" cy="120" rx="55" ry="34" fill="#34d399" stroke="#1e293b" stroke-width="3"/>
            <circle cx="220" cy="105" r="20" fill="#a7f3d0" stroke="#1e293b" stroke-width="3"/>
            <circle cx="226" cy="100" r="3" fill="#1e293b"/>
            <path d="M214 113 Q222 118 228 113" stroke="#1e293b" stroke-width="2.5" fill="none"/>
          </svg>`
      },
      {
        speaker: "Bạn",
        text: "\"Chắc là... không lắm. Chỉ bực ngay lúc bị thôi.\"",
        svg: `
          <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
            <rect width="320" height="200" fill="#f8fafc"/>
            <circle cx="160" cy="100" r="36" fill="#fde68a" stroke="#1e293b" stroke-width="3"/>
            <circle cx="148" cy="95" r="3.5" fill="#1e293b"/>
            <circle cx="172" cy="95" r="3.5" fill="#1e293b"/>
            <line x1="148" y1="114" x2="172" y2="112" stroke="#1e293b" stroke-width="3"/>
          </svg>`
      },
      {
        speaker: "Bác Rùa Chậm Rãi",
        text: "\"Vậy thì quy tắc vàng nè: Cho phép mình bực đúng 5 phút. Hết 5 phút, trả nỗi bực lại cho vũ trụ và đi làm một ngụm nước mát nhé!\"",
        svg: `
          <svg viewBox="0 0 320 200" xmlns="http://www.w3.org/2000/svg">
            <rect width="320" height="200" fill="#fef3c7"/>
            <circle cx="160" cy="100" r="40" fill="#fde68a" stroke="#1e293b" stroke-width="3"/>
            <path d="M142 108 Q160 124 178 108" stroke="#1e293b" stroke-width="3" fill="none"/>
            <circle cx="146" cy="92" r="4" fill="#1e293b"/>
            <circle cx="174" cy="92" r="4" fill="#1e293b"/>
            <text x="68" y="80" font-size="28">🌈</text>
            <text x="235" y="85" font-size="26">🥤</text>
          </svg>`
      }
    ]
  }
];
