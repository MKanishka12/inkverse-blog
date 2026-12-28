# Inkwell: Blog Platform with Comments (Thiranex Task 4)

Flask, MySQL-compatible database (TiDB Cloud), HTML, CSS, JavaScript.

## Run on Windows
1. Sign up at tidbcloud.com, create a free **Starter** instance (MySQL compatible).
   Click **Connect** and generate a password.
2. Copy `.env.example` to `.env` and fill in the host, user and password.
3. In PowerShell, inside this folder:

       py -m venv venv
       Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
       .\venv\Scripts\Activate.ps1
       pip install -r requirements.txt
       python init_db.py
       python app.py

4. Open http://127.0.0.1:5000

## GitHub
Create an empty repository on github.com, then:

    git init
    git add .
    git commit -m "Blog platform"
    git branch -M main
    git remote add origin YOUR_REPO_URL
    git push -u origin main

Check that `.env` is NOT on GitHub.

## Render
New > Web Service > choose the repository.
- Build command: `pip install -r requirements.txt`
- Start command: `gunicorn app:app`
- Instance type: Free
- Environment variables: every line of your `.env`, plus `PYTHON_VERSION` = `3.12.7`

## Troubleshooting
- `KeyError: 'SECRET_KEY'` or `'DB_HOST'`: `.env` or the Render variable is missing.
- `Access denied`: check DB_USER (it has a prefix) and DB_PASSWORD.
- SSL error: keep `DB_SSL=true`.
- First visit is slow: free Render services sleep when idle.
- Other errors: read the PowerShell window or Render Logs.

## Test checklist
- [ ] Register, log out, log in
- [ ] Create, view, edit, delete a post
- [ ] Add and delete a comment; try an empty one
- [ ] With a second account: no edit/delete buttons on others' posts
- [ ] Data is still there after restarting
- [ ] Check on a phone

## Submission
- Project: Blog Platform with Comments
- Description: A blog where registered users publish posts and discuss them in comments.
- Features: authentication, password hashing, post CRUD, comments, owner-only access, responsive design
- GitHub URL:
- Live URL:
- Screenshots: home, register, login, editor, post with comments, My posts, mobile view
