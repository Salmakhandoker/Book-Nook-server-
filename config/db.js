const { MongoClient, ServerApiVersion } = require("mongodb");

const uri = process.env.MONGODB_URI;

// Create client (singleton pattern)
const client = new MongoClient(uri, {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
});

let isConnected = false;

/* CONNECT DB SAFELY */
const connectDB = async () => {
  try {
    if (isConnected) {
      console.log("MongoDB already connected");
      return;
    }

    await client.connect();
    isConnected = true;

    console.log("✅ MongoDB Connected Successfully");
  } catch (error) {
    console.error("❌ MongoDB Connection Error:", error.message);
    process.exit(1); // stop server if DB fails
  }
};

module.exports = {
  client,
  connectDB,
};