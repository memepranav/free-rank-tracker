import "dotenv/config";
import express from "express";
import cors from "cors";
import settingsRouter from "./routes/settings.js";

const app = express();
const PORT = process.env.API_PORT || 3001;

app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());

app.use("/api/settings", settingsRouter);

app.get("/api/health", (_req, res) => res.json({ ok: true }));

app.listen(PORT, () => {
  console.log(`API server → http://localhost:${PORT}`);
});
