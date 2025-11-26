import React, { useEffect, useState } from "react";
import axios from "axios";
import './App.css';

function App() {
  const [todayData, setTodayData] = useState(null);
  const [dateData, setDateData] = useState(null);
  const [selectedDate, setSelectedDate] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [galleryData, setGalleryData] = useState([]);
  const [showGallery, setShowGallery] = useState(false);

  // Fetch today's APOD
  useEffect(() => {
    axios.get("http://localhost:5000/api/today")
      .then(res => setTodayData(res.data.data))
      .catch(err => {
        console.log(err);
        setError("Failed to fetch today's picture. Make sure backend is running on port 5000.");
      });
  }, []);

  // Fetch APOD by date
  const fetchByDate = () => {
    if (!selectedDate) {
      setError("Please select a date first");
      return;
    }
    
    // Check if date is in the future
    const selected = new Date(selectedDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (selected > today) {
      setError("Please select a date on or before today. APOD only has data for past dates.");
      setDateData(null);
      return;
    }
    
    setLoading(true);
    setError("");
    
    axios.get(`http://localhost:5000/api/date?date=${selectedDate}`)
      .then(res => {
        setDateData(res.data.data);
        setError("");
      })
      .catch(err => {
        console.log(err);
        setError("No picture available for this date. Please try another date.");
        setDateData(null);
      })
      .finally(() => setLoading(false));
  };

  // Fetch gallery (last 12 days)
  const fetchGallery = () => {
    setLoading(true);
    setError("");
    
    axios.get("http://localhost:5000/api/gallery")
      .then(res => {
        setGalleryData(res.data.data);
        setError("");
      })
      .catch(err => {
        console.log(err);
        setError("Failed to fetch gallery data.");
        setGalleryData([]);
      })
      .finally(() => setLoading(false));
  };

  // Fetch gallery when gallery view is opened
  useEffect(() => {
    if (showGallery && galleryData.length === 0) {
      fetchGallery();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showGallery]);

  return (
    <div className="app-container">
      <div className="navbar">
        <div className="nav-brand">NASA APOD</div>
        <div className="nav-links">
          <div
            className={`nav-link ${!showGallery ? 'active' : ''}`}
            onClick={() => { setShowGallery(false); setDateData(null); }}
          >
            Home
          </div>
          <div
            className={`nav-link ${showGallery ? 'active' : ''}`}
            onClick={() => setShowGallery(true)}
          >
            Gallery
          </div>
        </div>
      </div>

      <header className="app-header">
        <div className="header-left">
          <div className="app-title">NASA Astronomy Picture of the Day</div>
          <div className="app-sub">Explore NASA's daily photo — select a date to view past images</div>
        </div>
        <div className="header-right">
          <div className="jump-card">
            <div className="jump-label">Jump to Date:</div>
            <input
              className="date-input"
              type="date"
              max={new Date().toISOString().split('T')[0]}
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
            />
            <button className="btn" onClick={fetchByDate} disabled={loading}>{loading ? '...' : 'Go'}</button>
          </div>
        </div>
      </header>

      {error && (
        <div className="banner-error"><strong>Error:</strong> {error}</div>
      )}

      {showGallery ? (
        // Gallery View
        <div className="gallery-container">
          <div className="gallery-header">
            <h2>Last 12 Days Gallery</h2>
            <p>Click on any image to view details</p>
          </div>
          {loading ? (
            <div className="loading-message">Loading gallery...</div>
          ) : (
            <div className="gallery-grid">
              {galleryData.map((item, index) => (
                <div 
                  key={index} 
                  className="gallery-item"
                  onClick={() => {
                    setDateData(item);
                    setShowGallery(false);
                  }}
                >
                  <div className="gallery-img-wrapper">
                    <img src={item.url} alt={item.title} className="gallery-img" />
                  </div>
                  <div className="gallery-info">
                    <div className="gallery-date">{item.date}</div>
                    <div className="gallery-title">{item.title}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        // Hero View (Today's APOD or selected from gallery/date)
        (() => {
          const featured = dateData || todayData;
          if (!featured) {
            return (
              <div style={{ marginTop: 18 }}>
                <div className="card">
                  <div className="meta-desc">Today's picture will appear here once the backend is available.</div>
                </div>
              </div>
            );
          }

          return (
            <div className="hero">
              <div className="hero-left">
                <div className="media-wrapper">
                  <img src={featured.url} alt="APOD" className="media-img" />
                </div>
              </div>

              <div className="hero-right">
                <div className="date-pill">{featured.date}</div>
                <div className="hero-title">{featured.title}</div>
                <div className="hero-desc">{featured.explanation}</div>
              </div>
            </div>
          );
        })()
      )}
    </div>
  );
}

export default App;
