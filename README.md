# Kaitlyn Diuro — Resume website

A responsive React and TypeScript portfolio built with Vite. The site is static and deploys to GitHub Pages through GitHub Actions.

## Publish with GitHub Pages

This project is configured to publish from a repository named `kaitlyndiuro`. If your GitHub username is also `kaitlyndiuro`, its project-page URL is `https://kaitlyndiuro.github.io/kaitlyndiuro/`.

1. Create a GitHub repository named `kaitlyndiuro` if it does not already exist.
2. In this project directory, initialize Git and push the project to the repository's `main` branch:

   ```sh
   git init -b main
   git add .
   git commit -m "Prepare resume site for GitHub Pages"
   git remote add origin https://github.com/kaitlyndiuro/kaitlyndiuro.git
   git push -u origin main
   ```

3. In the repository, open **Settings → Pages** and set the build and deployment source to **GitHub Actions**.
4. Open **Actions** and wait for **Deploy resume to GitHub Pages** to complete. The site will be available at `https://<your-github-username>.github.io/`.

The workflow in `.github/workflows/deploy.yml` builds the site and publishes the `dist` directory on each push to `main`. In repository **Settings → Pages**, choose **GitHub Actions** as the source. Relative asset paths in the Vite build support the project-page URL.

## Local development

Install Node.js 22, then run:

```sh
npm install
npm run dev
```

Run `npm run build` to type-check the code and build the static site in `dist`.

## Editing the site

- `src/resume.ts` contains the experience history.
- `src/main.tsx` contains the page components, headline, skills, education, and resume download link.
- `src/styles.css` contains the responsive design and accessibility-related styles.
- `public/images/kaitlyn-diuro.jpg` is the optimized portrait used on the site.
- `public/Kaitlyn_Diuro_Resume_Website.pdf` is the downloadable resume.

The public site omits the phone number and email address.
