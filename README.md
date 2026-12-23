# MailMind AI 📧

### Your Intelligent AI-Powered Email Assistant

MailMind AI is a Flask-based email assistant that integrates Gmail with Google's Gemini AI to help users understand, analyze and respond to emails more efficiently.

## 🚀 Features

- **Gmail Integration:** Connect your Gmail account and view your inbox.
- **AI Email Analysis:** Generate AI-powered summaries and insights.
- **Smart Reply:** Generate email replies using different tones and lengths.
- **Persistent Analysis:** Save AI-generated analyses using SQLite.
- **Email Dashboard:** Search, filter and manage your inbox through a modern interface.

## 🛠️ Technologies Used

- Python
- Flask
- Google Gemini API
- Gmail API
- SQLite
- HTML, CSS and JavaScript

## ⚙️ Installation

1. Clone the repository:

   `git clone YOUR_GITHUB_REPOSITORY_URL`

2. Open the project directory:

   `cd MailMind-AI`

3. Create a virtual environment:

   `python -m venv venv`

4. Activate it on Windows:

   `venv\Scripts\activate`

5. Install dependencies:

   `pip install -r requirements.txt`

6. Create a `.env` file in the project root:

   ```env
   GEMINI_API_KEY=your_gemini_api_key
   GOOGLE_CLIENT_ID=your_google_client_id
   GOOGLE_CLIENT_SECRET=your_google_client_secret
   ```

7. Configure the Gmail API and Google OAuth credentials in Google Cloud Console. Add this authorized redirect URI:

   `http://127.0.0.1:5000/oauth2callback`

8. Run the application:

   `python app.py`

9. Open your browser:

   `http://127.0.0.1:5000/`

## 🔐 Security

- Never upload your `.env` file.
- Never share your Gmail OAuth tokens.
- Each user must configure their own Google credentials and Gemini API key.
- Gmail access requires Google OAuth authorization.

## 👨‍💻 Developer

Developed as a personal AI and Data Analytics project.

## 📌 Project Status

Under active development.
