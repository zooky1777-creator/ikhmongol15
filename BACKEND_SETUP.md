# IKH MONGOL V17 — backend бэлтгэл

Энэ багцыг GitHub Pages дээрээс Render-ийн Node backend руу шилжүүлэхээр бэлтгэв. `backend/` дотор Node сервер, PostgreSQL хүснэгтүүд болон V17 нийтийн сайтын файлууд бий. Нууц тохиргоо кодонд хадгалагдахгүй.

## Нэг домэйн дээр байршуулалт

Frontend болон API нь Render-ийн нэг HTTPS домэйнээс ажиллахаар тохируулагдана. Ингэснээр browser-ийн third-party cookie хязгаарлалтаас үүдэх админ нэвтрэлтийн асуудлыг багасгана. Frontend файлууд `backend/public/` дотор байрлана.

## Туршилтын байршуулалт

1. Neon дээр PostgreSQL database үүсгэж, connection string-ийг нууцлан хадгална.
2. Render-д GitHub-ээр нэвтэрч `ikhmongol15` repository-ийн `feature/platform-entry-admin-flow` branch дахь `render.yaml` Blueprint-ийг deploy хийнэ. Сонгох үйлчилгээ `$0` Free plan байна.
3. Deploy үед `DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` талбаруудыг Render-ийн нууц тохиргоонд оруулна. Админ нууц үг хамгийн багадаа 16 тэмдэгт байна; чат эсвэл кодонд оруулахгүй.
4. Render үүсгэсэн HTTPS сайт дээр `Платформ нээх → Админаар нэвтрэх` хэсгээр нэвтэрч туршина. `SITE_ORIGIN` нь Render-ийн HTTPS хаягаас автоматаар тодорхойлогдоно.

Render-ийн үнэгүй web service 15 минут идэвхгүй байхад унтарч, дараагийн хүсэлтээр ойролцоогоор нэг минутын дотор асна. Render-ийн Free Postgres 30 хоногийн дараа дуусдаг тул энэ тохиргоонд түүнийг холбохгүй; Neon-ийн Free PostgreSQL холбоос ашиглана. Үнэгүй үйлчилгээ нь туршилтын зориулалттай; чухал бодит хүсэлт хүлээн авахаас өмнө найдвартай төлөвлөгөө, нөөцлөлт сонгоно.

- [Render үнэгүй үйлчилгээний нөхцөл](https://render.com/docs/free)
- [Neon Free төлөвлөгөө](https://neon.com/docs/introduction/plans)
- Render deploy эхлүүлэх холбоос: https://render.com/deploy?repo=https%3A%2F%2Fgithub.com%2Fzooky1777-creator%2Fikhmongol15%2Ftree%2Ffeature%2Fplatform-entry-admin-flow

## Нууцлал

`DATABASE_URL`, админ email/password-ийг Render Dashboard дахь Environment тохиргоонд оруулна. Тэдгээрийг GitHub файлд, `.env.example`-д, эсвэл чатад хэзээ ч бичихгүй. Бодит хэрэглэгчийн хүсэлт цуглуулахаас өмнө нууцлалын мэдэгдэл болон хадгалах хугацааг баталгаажуулна.
