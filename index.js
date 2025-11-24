import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import { nanoid } from 'nanoid';
import dotenv from 'dotenv';
import QRCode from 'qrcode';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

// ===========================
//   DATABASE CONNECTION
// ===========================
mongoose.connect(process.env.MONGODB_URL)
  .then(() => console.log("DB connected successfully"))
  .catch((err) => console.log("Failed to connect to database", err));


// ===========================
//   URL SCHEMA & MODEL
// ===========================
const urlSchema = new mongoose.Schema({
  originalUrl: String,
  shortUrl: String,
  clicks: { type: Number, default: 0 },
});

const Url = mongoose.model("Url", urlSchema);


// ===========================
//     CREATE SHORT URL
// ===========================
app.post('/api/short', async (req, res) => {
  try {
    const { originalUrl } = req.body;

    if (!originalUrl) {
      return res.status(400).json({ message: "URL not found" });
    }

    const shortUrl = nanoid(8);
    const fullShortUrl = `http://localhost:3000/${shortUrl}`;

    // Generate QR Code
    const qrCodeImg = await QRCode.toDataURL(fullShortUrl);

    const url = new Url({ originalUrl, shortUrl });
    await url.save();

    return res.status(200).json({
      message: "URL successfully generated",
      url: {
        originalUrl,
        shortUrl,
        fullShortUrl,
        qrCodeImg,
      }
    });

  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Server error" });
  }
});


// ===========================
//     REDIRECT SHORT URL
// ===========================
app.get('/:shortUrl', async (req, res) => {
  try {
    const { shortUrl } = req.params;

    const url = await Url.findOne({ shortUrl });

    if (url) {
      url.clicks++;
      await url.save();
      return res.redirect(url.originalUrl);
    } else {
      return res.status(404).json({ error: "URL not found" });
    }

  } catch (error) {
    return res.status(500).json({ error: "Redirect server error" });
  }
});


// ===========================
//     START SERVER
// ===========================
app.listen(3000, () => console.log("Server is running on 3000"));
