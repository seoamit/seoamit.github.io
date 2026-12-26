# How to Edit & Update Your SEO Portfolio (No Coding Needed!)

Your entire website reads your information from **one single file**: **`content.json`**.

Whenever you get a new job, add a new case study, earn a certification, or want to add your LinkedIn link — you can update it straight from your browser in **60 seconds**.

---

## Step 1: Go to `content.json` on GitHub
1. Open your repository: **`https://github.com/seoamit/seoamit.github.io`**
2. Click the file named **`content.json`**.
3. Click the **pencil icon (✏️)** on the right side (*"Edit this file"*).

---

## Step 2: Change Any Text You Want
Just change the words **inside the quotation marks `" "`**. Keep commas `,`, curly braces `{ }`, and brackets `[ ]` where they are!

### Examples:
- **Add your LinkedIn URL:**
  ```json
  "linkedinUrl": "https://www.linkedin.com/in/your-handle",
  ```
- **Add your profile photo:**
  1. Upload your photo file (example: `amit.jpg`) to this same GitHub repo using **Add file → Upload files**.
  2. In `content.json`, change `"photoUrl": ""` to:
     ```json
     "photoUrl": "./amit.jpg",
     ```
- **Add your downloadable Resume PDF:**
  1. Upload your PDF (example: `Amit_Sutar_SEO.pdf`) to this repo.
  2. Change `"resumePdfUrl": ""` to:
     ```json
     "resumePdfUrl": "./Amit_Sutar_SEO.pdf",
     ```
- **Update the "Last updated" date:**
  ```json
  "lastUpdated": "January 2027"
  ```
- **Update a stat card:**
  ```json
  { "value": "7+ Yrs", "label": "SEO Experience", "accent": "default" }
  ```

---

## Step 3: Save Your Changes
1. Click the green **"Commit changes..."** button (top right).
2. Click **"Commit changes"** again to confirm.
3. Wait **~30–60 seconds**, then refresh **`https://seoamit.github.io/`**!

> **Tip:** If you ever accidentally delete a comma `,` or quote `"`, your site will show a friendly warning box instead of breaking. Just paste your `content.json` text into **https://jsonlint.com/** and it will point right to the missing comma!

---

## How to Turn On GitHub Pages (One-Time Setup)
1. In your repo `seoamit.github.io`, click **Settings** (top tab).
2. On the left menu, click **Pages**.
3. Under **Build and deployment → Source**, pick **Deploy from a branch**.
4. Select **Branch: `main`** and folder **`/ (root)`**, then click **Save**.
5. After ~1–2 minutes, your live portfolio link will appear at:
   **`https://seoamit.github.io/`**

---

## Where to Share Your Live Link
- **LinkedIn:** *Contact Info → Website* + *Featured* section
- **Resume PDF:** Put `https://seoamit.github.io/` right beside your email & phone
- **Naukri / Job Applications:** Portfolio / Website field
- **Recruiter Emails:** *"You can explore my interactive SEO case studies & AI search work here: https://seoamit.github.io/"*
