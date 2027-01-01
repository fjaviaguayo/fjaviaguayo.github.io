# Javier Aguayo — Swiss Banking & Compliance

This is an original static editorial website, ready for GitHub Pages. It requires no dependencies or build step.

## Review it
Open index.html in your browser. The navigation, analysis, categories and search work entirely in the browser. Open editor.html to try the authoring interface.

## Publish on GitHub Pages
1. Create a public GitHub repository (do not put confidential information or drafts in it).
2. Upload the files contained in this package directly to the root of the repository.
3. On GitHub, open Settings > Pages. Under Build and deployment choose Deploy from a branch, main, and / (root). Save.
4. Review the GitHub Pages URL before changing the domain.
5. To use javieraguayo.net, follow GitHub's current custom domain instructions: https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/about-custom-domains-and-github-pages. Verify domain ownership first and preserve existing email-related DNS records. Do not switch your existing site's DNS until you're happy with the new website. Your domain renewal is separate from free hosting.

## Add or edit articles without HTML
1. Open editor.html locally (or on your deployed site). For the included Markdown-formatted articles, optional ## headings, **bold**, *italics*, and [label](https://example.com) links preserve the editorial formatting. Separate paragraphs using blank lines.
2. Write the title, category, month, introduction and complete article. Use plain text; paragraphs are preserved. Select the featured article.
3. Add or update regulatory news with original source links. Enter a contact email and revise the author biography as needed.
4. Choose Download content.js. Replace content.js in your GitHub repository with the downloaded file, committing the change to main.
5. Wait for Pages to rebuild. Your editor is not a live CMS: draft changes are local to your browser until the new file is committed.

You can remove editor.html and editor.js from the hosted repository and keep them locally if you prefer not to expose the editor interface. It contains no account credentials or backend access. If you use the local editor, refresh its local content.js after publishing to avoid reverting earlier content. Any email added to this static site will be publicly visible.

## Before launch

The five articles, their original reference hyperlinks, eight regulatory news headlines and hyperlinks, contact details, and author biography and disclaimer have been migrated from your supplied original content. The portrait is cropped from your original About page screenshot. Review the imported article wording and external destinations, mobile layout, and professional details before switching your domain. The three articles whose source pages had no explicit publication date are left undated. The trailing duplicated "27" in the CDB heading was removed. Category labels were chosen for archive navigation.

## Files
- index.html — publication and site navigation
- style.css — responsive editorial styling
- app.js — article/news views, filtering and search
- content.js — editable publication data
- portrait.jpg — author portrait
- editor.html, editor.js — manual content authoring and file export
