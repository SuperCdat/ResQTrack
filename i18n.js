const I18N = {
  vi: {
    doc_title: "ResQTrack - Điều phối cấp cứu",
    section_title: "Các xe cứu thương sẵn sàng:",
    locate_auto: "Tự động định vị",
    locate_manual: "Chọn thủ công",
    tt_zoom_in: "Phóng to",
    tt_zoom_out: "Thu nhỏ",
    tt_theme: "Đổi giao diện sáng/tối",
    tt_lang: "Chuyển sang tiếng Anh",
    tt_satellite: "Chế độ vệ tinh",
    tt_map: "Bản đồ đường phố",
    account_signin: "Đăng nhập tài xế",
    signout: "Đăng xuất",
    driver_title: "Bảng điều khiển tài xế",
    label_name: "Tên xe cứu thương",
    label_phone: "Số điện thoại liên hệ",
    label_province: "Tỉnh / Thành phố hoạt động",
    label_status: "Trạng thái hoạt động",
    status_available: "🟢 Sẵn sàng phục vụ",
    status_busy: "🔴 Đang chở bệnh nhân (Bận)",
    status_offline: "⚪ Tạm ngưng hoạt động",
    btn_publish: "Cập nhật lên hệ thống",
    auth_title_signin: "Đăng nhập tài xế",
    auth_title_signup: "Tạo tài khoản tài xế",
    auth_email: "Email",
    auth_password: "Mật khẩu",
    auth_amb_name: "Tên xe cứu thương",
    auth_phone: "Số điện thoại liên hệ",
    auth_submit_signin: "Đăng nhập",
    auth_submit_signup: "Tạo tài khoản",
    auth_switch_to_signup: "Tạo tài khoản",
    auth_switch_to_signin: "Đã có tài khoản? Đăng nhập",
    auth_cancel: "Hủy",
    auth_unavailable: "Dịch vụ đăng nhập chưa sẵn sàng. Vui lòng thử lại sau.",
    err_invalid_credential: "Email hoặc mật khẩu không đúng.",
    err_email_in_use: "Email này đã được đăng ký.",
    err_weak_password: "Mật khẩu cần ít nhất 6 ký tự.",
    err_invalid_email: "Email không hợp lệ.",
    err_network: "Lỗi mạng. Vui lòng kiểm tra kết nối.",
    err_generic: "Có lỗi xảy ra. Vui lòng thử lại.",
    loading: "Đang tải...",
    locating: "Đang định vị...",
    auth_loc_hint: "Khi bấm Tạo tài khoản, trình duyệt sẽ xin quyền vị trí để tự chọn sẵn tỉnh/thành hoạt động của bạn.",
    auth_locating: "Đang xác định vị trí của bạn...",
    care_title_driver: "Trang bị & thuốc trên xe",
    care_oxygen: "Bình oxy",
    equip_aed: "Máy sốc tim (AED)",
    equip_ecg: "Máy theo dõi tim (ECG)",
    equip_suction: "Máy hút dịch",
    equip_ventilator: "Máy thở",
    equip_splint: "Nẹp & ván cố định cột sống",
    care_meds_title: "Thuốc trên xe (tên thuốc – dùng cho tình trạng nào)",
    care_med_name: "Tên thuốc",
    care_med_for: "Dùng cho tình trạng",
    care_add_med: "+ Thêm thuốc",
    care_remove: "Xóa",
    care_notes: "Ghi chú thêm",
    care_user_title: "Trang bị trên xe",
    care_meds_user: "Thuốc trên xe",
    care_disclaimer: "Do tài xế tự khai báo",
    lang_btn: "EN",
    info_select_title: "Chọn một xe cứu thương",
    phone_placeholder: "Sđt: ---",
    phone_label: "Sđt: {phone}",
    phone_none: "Chưa có số điện thoại",
    call_now: "📞",
    eta_idle: "⏱️ Đang tính toán đường đi...",
    eta_calculating: "Đang tính toán tuyến đường...",
    eta_detail:
      "⏱️ Dự kiến: <b>{min} phút</b> | 📏 Khoảng cách: <b>{km} km</b>" +
      '<br><small style="opacity: 0.75;">' +
      "(Thời gian ước tính, chưa có dữ liệu giao thông trực tiếp)</small>",
    card_eta: "{min} phút ({km} km)",
    card_hint: "Chọn để xem thông tin và tuyến đường",
    card_calculating: "Đang tính toán...",
    empty_list: "Không tìm thấy xe cứu thương trong khu vực này.",
    default_amb_name: "Xe cứu thương",
    popup_gps: "Bạn đang ở khoảng {m} mét quanh điểm này",
    popup_manual: "Đây là vị trí xuất phát bạn đã chọn thủ công.",
    alert_gps_error:
      "Không thể xác định vị trí của bạn. " +
      "Vui lòng kiểm tra quyền truy cập vị trí hoặc chọn thủ công.",
    alert_need_start:
      "Vui lòng bấm 'Tự động định vị' hoặc 'Chọn thủ công' trước để chọn điểm xuất phát!",
    alert_routing_lib: "Không thể tải thư viện tìm đường. Vui lòng thử lại sau.",
    pothole_still_there: "Vẫn còn",
    pothole_fixed: "Đã sửa",
    save_offline_view: "Lưu khu vực xem offline",
    saving_tiles: "Đang lưu {n} ô bản đồ...",
    saving_progress: "Đang lưu {done}/{total}...",
    saved_tiles: "Đã lưu {n} ô bản đồ",
    online_required: "Cần kết nối mạng để lưu.",
    offline_unavailable: "Trình duyệt không hỗ trợ lưu offline.",
    save_requires_satellite: "Hãy bật chế độ vệ tinh trước.",
    report_title: "Báo cáo sự cố",
    hazard_pothole: "Ổ gà",
    hazard_accident: "Tai nạn",
    hazard_flooding: "Ngập nước",
    hazard_debris: "Vật cản",
    hazard_closure: "Đường đóng",
    report_hazard_title: "Nguy hiểm khác",
    hazard_report_here: "Báo cáo tại đây",
    hazard_toast_title: "⚠️ {what} cách {m}m. Vẫn còn chứ?",
    report_sent: "Đã gửi báo cáo.",
    report_failed: "Không gửi được báo cáo.",
    report_toggle: "Thu gọn / Mở rộng báo cáo sự cố",
    report_note_placeholder: "Ghi chú ngắn (tùy chọn)...",
    report_duplicate_warn: "Đã có cảnh báo tương tự ngay gần đây.",
    hazard_remove: "Gỡ sự cố",
    hazard_removed: "Đã gỡ sự cố.",
    hazard_reported_at: "Lúc {time}",
    hazard_verified_badge: "Đã xác nhận",
    hazard_list_empty: "Chưa có sự cố nào trong khu vực này.",
    call_on_system: "Gọi qua hệ thống",
    call_sent_title: "Đã gửi yêu cầu",
    call_sent_text: "Tài xế đã nhận được cuộc gọi của bạn. Vui lòng chờ phản hồi.",
    call_accepted_title: "Tài xế đã chấp nhận",
    call_accepted_text: "Tài xế đang đến. Tuyến đường đã được hiển thị trên bản đồ.",
    call_failed: "Không gửi được yêu cầu. Vui lòng thử lại.",
    driver_incoming_title: "Bệnh nhân cần bạn",
    driver_incoming_info: "Có bệnh nhân cách bạn khoảng {m} mét.",
    driver_navigate: "Dẫn đường đến bệnh nhân",
    driver_accept: "Chấp nhận & hiện đường đi",
    auth_id_card: "Ảnh căn cước công dân",
    auth_face_photo: "Ảnh khuôn mặt tài xế",
    err_missing_docs: "Vui lòng tải lên ảnh căn cước công dân và ảnh khuôn mặt.",
    err_doc_too_large: "Ảnh quá lớn. Vui lòng chọn ảnh dưới 5MB.",
    err_doc_invalid: "Không đọc được ảnh. Vui lòng chọn ảnh khác.",
    driver_complete_btn: "Hoàn thành đến điểm đến?",
    driver_confirm_btn: "Bạn chắc chắn đã đến nơi?",
    driver_trip_done: "Đã hoàn thành chuyến đi. Xe đã sẵn sàng.",
    driver_callback_btn: "Gọi lại",
    call_phone_title: "Số điện thoại của bạn",
    call_phone_hint: "Tài xế sẽ dùng số này để gọi lại cho bạn nếu cần.",
    call_phone_placeholder: "Số điện thoại",
    call_phone_send: "Gửi yêu cầu",
    call_phone_invalid: "Vui lòng nhập số điện thoại hợp lệ (8–15 chữ số).",
    auth_license_plate: "Biển số xe cứu thương",
    auth_data_secure: "Mọi dữ liệu tài xế đều được bảo mật.",
    auth_medical_unit: "Đơn vị y tế công tác",
    auth_upload_choose: "Chọn ảnh",
    call_ok: "OK",
    report_sending: "Đang gửi...",
    report_wait_seconds: "Vui lòng chờ {s} giây.",
    call_history_title: "Lịch sử cuộc gọi",
    call_history_empty: "Chưa có cuộc gọi nào",
    call_history_accepted: "Đã nhận",
    call_history_completed: "Đã hoàn thành",
    hospital_pick_title: "Chọn bệnh viện đến",
    hospital_pick_empty: "Không có bệnh viện nào gần đây",
    hospital_distance: "{km} km",
    hospital_route_to: "Dẫn đường đến {name}",
    driver_arrived_hospital_btn: "Đã đến bệnh viện?",
    driver_hospital_arrived_msg: "Đã đến bệnh viện. Xe đã sẵn sàng.",
  },
  en: {
    doc_title: "ResQTrack - Emergency Dispatch",
    section_title: "Available ambulances:",
    locate_auto: "Auto locate",
    locate_manual: "Pick manually",
    tt_zoom_in: "Zoom In",
    tt_zoom_out: "Zoom Out",
    tt_theme: "Toggle Theme",
    tt_lang: "Switch to Vietnamese",
    tt_satellite: "Satellite view",
    tt_map: "Street map",
    account_signin: "Driver sign in",
    signout: "Sign out",
    driver_title: "Driver dashboard",
    label_name: "Ambulance name",
    label_phone: "Contact phone number",
    label_province: "Province / City of operation",
    label_status: "Status",
    status_available: "🟢 Available",
    status_busy: "🔴 Transporting a patient (Busy)",
    status_offline: "⚪ Offline",
    btn_publish: "Update on the system",
    auth_title_signin: "Driver sign in",
    auth_title_signup: "Create a driver account",
    auth_email: "Email",
    auth_password: "Password",
    auth_amb_name: "Ambulance name",
    auth_phone: "Contact phone number",
    auth_submit_signin: "Sign in",
    auth_submit_signup: "Create account",
    auth_switch_to_signup: "Create account",
    auth_switch_to_signin: "Have an account? Sign in",
    auth_cancel: "Cancel",
    auth_unavailable: "Sign-in is not available right now. Please try again later.",
    err_invalid_credential: "Incorrect email or password.",
    err_email_in_use: "This email is already registered.",
    err_weak_password: "Password must be at least 6 characters.",
    err_invalid_email: "Invalid email address.",
    err_network: "Network error. Please check your connection.",
    err_generic: "Something went wrong. Please try again.",
    loading: "Loading...",
    locating: "Locating...",
    auth_loc_hint: "When you tap Create account, your browser will ask for location access so we can preselect your province/city.",
    auth_locating: "Finding your location...",
    care_title_driver: "On-board equipment & medication",
    care_oxygen: "Oxygen cylinder",
    equip_aed: "Defibrillator (AED)",
    equip_ecg: "ECG monitor",
    equip_suction: "Suction unit",
    equip_ventilator: "Ventilator",
    equip_splint: "Splints & spinal board",
    care_meds_title: "Medication on board (medication – condition it is for)",
    care_med_name: "Medication",
    care_med_for: "Used for (condition)",
    care_add_med: "+ Add medication",
    care_remove: "Remove",
    care_notes: "Other notes",
    care_user_title: "On-board equipment",
    care_meds_user: "Medication on board",
    care_disclaimer: "Self-reported by the driver",
    lang_btn: "VI",
    info_select_title: "Select an ambulance",
    phone_placeholder: "Phone: ---",
    phone_label: "Phone: {phone}",
    phone_none: "No phone number available",
    call_now: "📞",
    eta_idle: '<span class="material-symbols-outlined">schedule</span> Calculating route...',
    eta_calculating: "Calculating route...",
    eta_detail:
      '<span class="material-symbols-outlined">schedule</span> Estimated: <b>{min} min</b> | ' +
      '<span class="material-symbols-outlined">straighten</span> Distance: <b>{km} km</b>' +
      '<br><small style="opacity: 0.75;">' +
      "(Estimated time, no live traffic data)</small>",
    card_eta: "{min} min ({km} km)",
    card_hint: "Select to view details and route",
    card_calculating: "Calculating...",
    empty_list: "No ambulances found in this area.",
    default_amb_name: "Ambulance",
    popup_gps: "You are within about {m} meters of this point",
    popup_manual: "This is the starting point you selected manually.",
    alert_gps_error:
      "Unable to determine your location. " +
      "Please check location permissions or pick manually.",
    alert_need_start:
      "Please press 'Auto locate' or 'Pick manually' first to set a starting point!",
    alert_routing_lib: "Could not load the routing library. Please try again later.",
    pothole_still_there: "Still there",
    pothole_fixed: "Fixed",
    save_offline_view: "Save current view offline",
    saving_tiles: "Saving {n} map tiles...",
    saving_progress: "Saving {done}/{total}...",
    saved_tiles: "Saved {n} map tiles",
    online_required: "Needs a network connection to save.",
    offline_unavailable: "Browser doesn't support offline saving.",
    save_requires_satellite: "Turn on satellite view first.",
    report_title: "Report incident",
    hazard_pothole: "Pothole",
    hazard_accident: "Accident",
    hazard_flooding: "Flooding",
    hazard_debris: "Debris",
    hazard_closure: "Road closed",
    report_hazard_title: "Other hazard",
    hazard_report_here: "Report here",
    hazard_toast_title: "{what} {m}m ahead. Still there?",
    report_sent: "Report sent.",
    report_failed: "Could not send report.",
    report_toggle: "Toggle incident report panel",
    report_note_placeholder: "Short note (optional)...",
    report_duplicate_warn: "A similar hazard was just reported nearby.",
    hazard_remove: "Remove hazard",
    hazard_removed: "Hazard removed.",
    hazard_reported_at: "At {time}",
    hazard_verified_badge: "Verified",
    hazard_list_empty: "No active hazards in this area.",
    call_on_system: "Call via system",
    call_sent_title: "Request sent",
    call_sent_text: "The driver has got your call. Please wait for a response.",
    call_accepted_title: "Driver accepted",
    call_accepted_text: "The driver is on the way. The route is now shown on the map.",
    call_failed: "Could not send the request. Please try again.",
    driver_incoming_title: "A patient needs you",
    driver_incoming_info: "A patient is about {m} meters away.",
    driver_navigate: "Navigate to patient",
    driver_accept: "Accept & show path",
    auth_id_card: "Citizen ID card photo",
    auth_face_photo: "Driver face photo",
    err_missing_docs: "Please upload your ID card photo and face photo.",
    err_doc_too_large: "Image is too large. Please choose one under 5MB.",
    err_doc_invalid: "Could not read the image. Please choose a different one.",
    driver_complete_btn: "Complete trip to destination?",
    driver_confirm_btn: "Are you sure you have arrived?",
    driver_trip_done: "Trip completed. You are now available.",
    driver_callback_btn: "Call back",
    call_phone_title: "Your phone number",
    call_phone_hint: "The driver will use this number to call you back if needed.",
    call_phone_placeholder: "Phone number",
    call_phone_send: "Send request",
    call_phone_invalid: "Please enter a valid phone number (8–15 digits).",
    auth_license_plate: "Ambulance license plate",
    auth_data_secure: "All driver data is kept secure.",
    auth_medical_unit: "Medical unit",
    auth_upload_choose: "Choose photo",
    call_ok: "OK",
    report_sending: "Sending...",
    report_wait_seconds: "Please wait {s} seconds.",
    call_history_title: "Call history",
    call_history_empty: "No calls yet",
    call_history_accepted: "Accepted",
    call_history_completed: "Completed",
    hospital_pick_title: "Choose destination hospital",
    hospital_pick_empty: "No hospitals found nearby",
    hospital_distance: "{km} km",
    hospital_route_to: "Route to {name}",
    driver_arrived_hospital_btn: "Arrived at hospital?",
    driver_hospital_arrived_msg: "Arrived at hospital. You are now available.",
  }
};

let currentLang = "vi";

try {
  const saved = localStorage.getItem("resqtrack-lang");
  if (saved === "vi" || saved === "en") currentLang = saved;
} catch (e) {}

function t(key, params = {}) {
  const dict = I18N[currentLang] || I18N.vi;
  let text = dict[key] !== undefined ? dict[key] : (I18N.vi[key] || key);

  Object.keys(params).forEach((p) => {
    text = text.split("{" + p + "}").join(params[p]);
  });

  return text;
}

const PROVINCE_EN = {
  "Cần Thơ": "Can Tho",
  "Hồ Chí Minh": "Ho Chi Minh City",
  "Hà Nội": "Hanoi",
  "Đà Nẵng": "Da Nang"
};

function localizeProvince(name) {
  if (currentLang === "vi") return name;
  return PROVINCE_EN[name] || name;
}

function localizeName(name) {
  if (!name || currentLang === "vi") return name;

  return name
    .replace(/^Xe\s+(\d+)/, "Ambulance $1")
    .replace("Bệnh viện Cho Rẫy - Q5", "Cho Ray Hospital - D5")
    .replace("BV Bạch Mai", "Bach Mai Hospital");
}

function applyStaticTranslations() {
  document.documentElement.lang = currentLang;
  document.title = t("doc_title");

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });

  document.querySelectorAll("[data-i18n-title]").forEach((el) => {
    el.title = t(el.dataset.i18nTitle);
  });

  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => {
    el.placeholder = t(el.dataset.i18nPlaceholder);
  });
}

function updateLangButton() {
  const btn = document.getElementById("langtoggle");
  if (!btn) return;

  btn.textContent = t("lang_btn");
  btn.title = t("tt_lang");
}

function ToggleLanguage() {
  currentLang = currentLang === "vi" ? "en" : "vi";

  try {
    localStorage.setItem("resqtrack-lang", currentLang);
  } catch (e) {}

  if (typeof refreshLanguageUI === "function") {
    refreshLanguageUI();
  }
}