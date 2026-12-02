# Floresa Code Academy

Ky projekt përmban ballinën, katalogun e kurseve, formularin që hap WhatsApp-in,
seksionin për Vranjevc dhe galerinë me mundësi për ngarkim fotosh.
Punon me **Node.js 22 ose më të ri** dhe nuk kërkon instalim paketash apo bazë të dhënash.

## Nise lokalisht

1. Shpaketo ZIP-in dhe hape dosjen `FloresaCodeAcademy`.
2. Kopjo `.env.example` në `.env` dhe plotëso `GALLERY_ADMIN_PASSWORD`.
   Mund të gjenerosh një fjalëkalim të rastësishëm me këtë komandë:

   ```bash
   node -e "console.log(require('node:crypto').randomBytes(24).toString('base64url'))"
   ```

3. Nga kjo dosje ekzekuto `npm start`.
4. Hape `http://localhost:3000`. Për të shtuar foto, hape
   `http://localhost:3000/admin`. Emri i përdoruesit është `admin` dhe fjalëkalimi
   është ai që vendose në `.env`.

## Nxirre live

1. Ngarko dosjen e plotë në një VPS ose hosting që ekzekuton Node.js. Mbaje
   dosjen e projektit jashtë `public_html` nëse përdor hosting me një rrënjë
   të veçantë për skedarët statikë.
2. Te `.env` cakto `SITE_URL` te adresa finale me HTTPS, p.sh.
   `SITE_URL=https://zogaj.academy` nëse ky është domeni ku po e vendos.
3. Nise me `npm start` dhe konfiguro hostin që ta mbajë procesin aktiv pas
   rinisjes së serverit. Në VPS mbaje aplikacionin në `127.0.0.1:3000` dhe
   përcille trafikun HTTPS te ky port përmes Nginx ose reverse proxy të serverit.
   Nëse platforma kërkon që aplikacioni të dëgjojë në të gjitha ndërfaqet,
   cakto `HOST=0.0.0.0` dhe përdor portin e platformës.
4. Hape domenin dhe kontrollo galerinë e formularin. Për galerinë hyr te `/admin`
   nga domeni i publikuar. Pastaj përdor **Shto foto** te seksioni përkatës.

Hosting vetëm për HTML/CSS nuk mund ta ekzekutojë serverin që ruan fotot.
Skedarët e faqes ndodhen te `public/`. Serveri shërben vetëm skedarët e asaj dosjeje.

## Fotot dhe përditësimet

- Fotot fillestare janë te `public/assets/galeria/`.
- Fotot e shtuara nga administrimi ruhen te `data/` ose te shtegu i caktuar
  me `GALLERY_DATA_DIR`. Përdor disk të qëndrueshëm dhe ruaje këtë dosje kur
  përditëson kodin ose kur bën backup. Nëse përdor një shteg tjetër, kopjo në të
  edhe dosjen `data/` nga paketa, kur ajo përmban foto të importuara.
- Formulari e hap WhatsApp-in me mesazh të gatshëm për numrin **049 920 892**.
  Kërkesa dërgohet kur prindi shtyp **Dërgo** në WhatsApp.
