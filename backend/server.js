import express from "express";
import axios from "axios";
import dotenv from "dotenv";
import cors from "cors";

dotenv.config();
const app = express();
app.use(cors());

const BASE_URL = "https://api.nasa.gov/planetary/apod";

let cache = {};

// Route: Today's APOD
app.get("/api/today", async (req, res) => {
  try {
    if (cache.today) {
      return res.json({ fromCache: true, data: cache.today });
    }

    const response = await axios.get(BASE_URL, {
      params: {
        api_key: process.env.NASA_API_KEY?.trim(),
      },
    });

    cache.today = response.data;
    res.json({ fromCache: false, data: response.data });
  } catch (err) {
    console.error('Error fetching today APOD:', err?.toString(), err?.response?.data);
    res.status(500).json({ error: "Failed to fetch NASA data" });
  }
});

// Route: APOD for specific date
app.get("/api/date", async (req, res) => {
  const date = req.query.date;

  if (!date)
    return res.status(400).json({ error: "Date is required in YYYY-MM-DD format" });

  if (cache[date]) {
    return res.json({ fromCache: true, data: cache[date] });
  }

  try {
    const response = await axios.get(BASE_URL, {
      params: {
        api_key: process.env.NASA_API_KEY?.trim(),
        date: date,
      },
    });

    cache[date] = response.data;
    res.json({ fromCache: false, data: response.data });
  } catch (err) {
    console.error(`Error fetching APOD for date ${date}:`, err?.toString(), err?.response?.data);
    res.status(500).json({ error: "Failed to fetch NASA data" });
  }
});

// Route: Gallery - Last 12 days of APOD
app.get("/api/gallery", async (req, res) => {
  try {
    const cacheKey = 'gallery_12days';
    
    if (cache[cacheKey]) {
      console.log('✅ Serving gallery from cache');
      return res.json({ fromCache: true, data: cache[cacheKey] });
    }

    // Calculate date range for last 12 days
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - 11); // 11 days back + today = 12 days

    const formatDate = (date) => {
      return date.toISOString().split('T')[0];
    };

    const requestParams = {
      api_key: process.env.NASA_API_KEY?.trim(),
      start_date: formatDate(startDate),
      end_date: formatDate(endDate),
    };

    console.log('📡 Requesting NASA API with params:', {
      url: BASE_URL,
      start_date: requestParams.start_date,
      end_date: requestParams.end_date,
      api_key: requestParams.api_key ? `${requestParams.api_key.substring(0, 8)}...` : 'MISSING'
    });

    const response = await axios.get(BASE_URL, {
      params: requestParams,
      timeout: 10000, // 10 second timeout
    });

    console.log('✅ NASA API responded with status:', response.status);

    // NASA API returns array when using date range
    const galleryData = Array.isArray(response.data) ? response.data.reverse() : [response.data];
    
    cache[cacheKey] = galleryData;
    console.log(`✅ Cached ${galleryData.length} gallery items`);
    res.json({ fromCache: false, data: galleryData });
  } catch (err) {
    console.error('❌ Error fetching gallery APOD:');
    console.error('  Error type:', err.name);
    console.error('  Error message:', err.message);
    
    if (err.response) {
      // The request was made and the server responded with a status code
      console.error('  Response status:', err.response.status);
      console.error('  Response headers:', err.response.headers);
      console.error('  Response data:', err.response.data);
      
      res.status(err.response.status).json({ 
        error: "Failed to fetch gallery data from NASA API",
        details: err.response.data,
        statusCode: err.response.status
      });
    } else if (err.request) {
      // The request was made but no response was received
      console.error('  No response received from NASA API');
      console.error('  Request details:', err.request);
      
      res.status(503).json({ 
        error: "NASA API is not responding",
        details: "Service unavailable"
      });
    } else {
      // Something happened in setting up the request
      console.error('  Request setup error:', err.message);
      
      res.status(500).json({ 
        error: "Failed to fetch gallery data",
        details: err.message
      });
    }
  }
});

app.listen(5000, () => console.log("🚀 Backend running on http://localhost:5000"));
