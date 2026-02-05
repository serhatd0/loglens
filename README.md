# LogLens - Live Viewer 🔍
> **Loglarınızı siyah ekrandan kurtarın! Modern, Web Tabanlı, Gerçek Zamanlı Log İzleyici.**

LogLens, terminalde akan (`tail -f`) sıkıcı logları, modern bir web arayüzüne taşıyan hafif bir CLI aracıdır.
Log dosyanıza gelen her satırı anlık olarak yakalar, renklendirir ve filtreleme yapmanızı sağlar.

![LogLens](https://via.placeholder.com/800x400?text=LogLens+Dashboard+Preview)

## 🚀 Hızlı Kurulum

Bilgisayarınıza (veya sunucunuza) global bir araç olarak kurun:

```bash
npm install -g loglens-live-viewer
```

## � Kullanım

Kurulumdan sonra herhangi bir terminalden `loglens` komutunu kullanabilirsiniz.

### 1. Varsayılan Kullanım
Komutu çalıştırdığınız klasördeki `app.log` dosyasını arar ve tarayıcıyı otomatik açar.

```bash
loglens
```

### 2. Belirli Bir Dosyayı İzleme
İstediğiniz herhangi bir log dosyasını izleyebilirsiniz:

```bash
loglens --file /var/log/nginx/error.log
```
veya kısa hali:
```bash
loglens -f my-app.log
```

### 3. Farklı Port Kullanma
Eğer 3000 portu doluysa veya başka bir port kullanmak isterseniz:

```bash
loglens -p 8080
```

---

## ✨ Özellikler

- **⚡ Sıfır Gecikme:** WebSockets ile anlık veri akışı.
- **� Otomatik Renklendirme:** 
  - `ERROR` / `FAIL` -> 🔴 Kırmızı
  - `WARN` -> 🟡 Sarı
  - `INFO` -> 🔵 Mavi
  - `SUCCESS` -> 🟢 Yeşil
- **🔍 Arama ve Filtreleme:** Sadece "Error"ları göster diyebilir veya metin araması yapabilirsiniz.
- **⏸️ Durdur/Devam Et:** Log akışını tek tıkla durdurup inceleyin, kaçırdığınız bir şey olmasın.
- **🌙 Dark Mode:** Göz yormayan, profesyonel tasarım.

---

## 👨‍💻 Geliştiriciler İçin

Bu proje açık kaynaklıdır ve geliştirilmeye açıktır.

**Yerel Geliştirme Ortamı Kurulumu:**

1. Repoyu klonlayın.
2. Bağımlılıkları yükleyin: `npm run install:all`
3. Dev modunda başlatın: `npm run dev`

**Teknoloji Stack'i:** Node.js, Socket.io, React, Vite, TailwindCSS.

---

**LogLens** ile hata ayıklamak artık daha keyifli! 🚀
