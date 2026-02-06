// Automatically picks the right URL based on where it's running
const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

export default API_URL;