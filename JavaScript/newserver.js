const express = require("express");
const mongoose = require("mongoose");
const multer = require("multer");
const app = express();
const PORT = 3000;

// ==========================
// 1. MONGODB CONNECTION
// ==========================
mongoose
  .connect("mongodb+srv://felixbseva_db_user:UB7avHyl4OthWG6y@stidatabase.xp8rogp.mongodb.net/", {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  })
  .then(() => console.log(" MongoDB Connected"))
  .catch((err) => console.error(" MongoDB Error:", err));

// ==========================
// 2. PRODUCT SCHEMA (single image)
// ==========================
const productSchema = new mongoose.Schema({
  name: String,
  category: String,
  subcategory: String,
  price: Number,
  description: String,
  image: {
    data: Buffer,
    contentType: String,
  },
}, { strict: false }); // Allow fields not in schema

const Product = mongoose.model("Product", productSchema);

// ==========================
// 3. MULTER SETUP (single file)
// ==========================
const upload = multer({ storage: multer.memoryStorage() });

// Parse form data
app.use(express.urlencoded({ extended: true }));
app.use(express.static('.')); // Serve static files (HTML, CSS, JS) from root
app.use(express.json()); // Parse JSON bodies

// ==========================
// 4. UPLOAD PRODUCT + IMAGE
// ==========================
app.post("/upload", upload.single("image"), async (req, res) => {
  try {
    // Check if file was uploaded
    if (!req.file) {
      return res.status(400).send("❌ No image uploaded. Please select an image file.");
    }

    console.log(`Uploading product: ${req.body.name}`);
    console.log(`Image: ${req.file.originalname}, Type: ${req.file.mimetype}, Size: ${req.file.size} bytes`);

    const newProduct = new Product({
      name: req.body.name,
      category: req.body.category || "",
      subcategory: req.body.subcategory || "",
      price: parseFloat(req.body.price) || 0,
      description: req.body.description || "",
      image: {
        data: req.file.buffer,
        contentType: req.file.mimetype,
      },
    });

    await newProduct.save();
    console.log("✅ Product saved successfully");
    res.send("✅ Product with image uploaded successfully!");
  } catch (err) {
    console.error("❌ Upload error:", err);
    res.status(500).send("❌ Upload failed: " + err.message);
  }
});

// ==========================
// 5. DISPLAY ALL PRODUCTS + IMAGES
// ==========================
app.get("/products", async (req, res) => {
  try {
    const products = await Product.find();

    let html = "<h2>Product List</h2>";

    if (products.length === 0) {
      html += "<p>No products found.</p>";
    } else {
      products.forEach((p) => {
        html += `<div style="margin-bottom:20px; border: 1px solid #ccc; padding: 10px;">`;
        html += `<h3>${p.name || 'Unnamed Product'}</h3>`;
        html += `<p><strong>Category:</strong> ${p.category || 'N/A'}</p>`;
        html += `<p><strong>Subcategory:</strong> ${p.subcategory || 'N/A'}</p>`;
        html += `<p><strong>Price:</strong> ₱${p.price || 0}</p>`;
        html += `<p><strong>Description:</strong> ${p.description || 'No description'}</p>`;

        if (p.image && p.image.data) {
          const base64Img = Buffer.isBuffer(p.image.data) 
            ? p.image.data.toString("base64") 
            : p.image.data;
          const contentType = p.image.contentType || "image/jpeg";
          html += `<img src="data:${contentType};base64,${base64Img}" width="200" style="border: 1px solid #ddd;" />`;
        } else {
          html += `<p>No image available</p>`;
        }

        html += `</div><hr>`;
      });
    }

    res.send(html);
  } catch (err) {
    console.error("❌ Error fetching products:", err);
    res.status(500).send("❌ Failed to fetch products: " + err.message);
  }
});

// ==========================
// 6. SIMPLE UPLOAD PAGE
// ==========================
app.get("/", (req, res) => {
  res.send(`
    <h2>Upload Product (Single Image)</h2>

    <form action="/upload" method="POST" enctype="multipart/form-data">
      <label>Product Name:</label><br>
      <input type="text" name="name" required><br><br>

      <label>Description:</label><br>
      <textarea name="description" required></textarea><br><br>

      <label>Upload Image:</label><br>
      <input type="file" name="image" required><br><br>

      <button type="submit">Upload Product</button>
    </form>

    <hr>
    <a href="/products">View All Products</a>
  `);
});

// ==========================
// 7. START SERVER
// ==========================
app.listen(PORT, () =>
  console.log(`🚀 Server running on http://localhost:${PORT}`)
);
