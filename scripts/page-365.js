/*
  Runs after the build. Apps like WhatsApp read a page's title and picture
  without running any JavaScript, so /365 gets its own copy of index.html with
  its own preview. vercel.json sends /365 to it.
*/
const fs = require("fs");
const path = require("path");

const host = process.env.VERCEL_PROJECT_PRODUCTION_URL || "portfolio-two-pied-7bg5h9v8g0.vercel.app";
const title = "365 | A photo a day, by Collins Nudekor";
const about = "I took a photo every day of 2026, all on a Samsung phone. Walk through my favourites, then sign the board.";
const picture = `https://${host}/exhibition/preview.jpg`;

const build = path.join(process.cwd(), process.env.BUILD_PATH || "build");
const html = fs.readFileSync(path.join(build, "index.html"), "utf8")
  .replace(/<title>[\s\S]*?<\/title>/, "")
  .replace(/<meta\s+(?:name|property)="(?:description|og:[a-z:]+|twitter:[a-z:]+)"[^>]*>/g, "")
  .replace("</head>", `<title>${title}</title>
<meta name="description" content="${about}"/>
<meta property="og:type" content="website"/>
<meta property="og:url" content="https://${host}/365"/>
<meta property="og:title" content="${title}"/>
<meta property="og:description" content="${about}"/>
<meta property="og:image" content="${picture}"/>
<meta property="og:image:type" content="image/jpeg"/>
<meta property="og:image:width" content="1200"/>
<meta property="og:image:height" content="630"/>
<meta property="og:image:alt" content="365, 2026, surrounded by photos from the year"/>
<meta name="twitter:card" content="summary_large_image"/>
<meta name="twitter:title" content="${title}"/>
<meta name="twitter:description" content="${about}"/>
<meta name="twitter:image" content="${picture}"/>
</head>`);
fs.writeFileSync(path.join(build, "365.html"), html);
console.log(`365.html: shared as "${title}"`);
