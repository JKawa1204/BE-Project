import { Router } from "express";
import { GetNewsResponse } from "@workspace/api-zod";
import { fetchNewsForCountry } from "../lib/marketData.js";

const router = Router();

router.get("/news", async (req, res) => {
  try {
    const country = (req.query.country as string) || "US";
    const query = req.query.query as string | undefined;

    const articles = await fetchNewsForCountry(country, query);
    const parsed = GetNewsResponse.parse(articles);
    res.json(parsed);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch news" });
  }
});

export default router;
