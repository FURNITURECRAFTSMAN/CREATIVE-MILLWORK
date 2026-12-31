# Creative Millwork website

**Add photos:** open `photos`, then the category, then the project type. Click Add file > Upload files, drop the pictures in, and click Commit changes. The site updates by itself in a minute or two.

- Folders are the categories: `photos/Category/Type/picture.jpg`. Rename or add folders and the site follows.
- `photos/Homepage` holds the home page favorites. Make one folder per project. The folder name is the title. Start names with 1, 2, 3 to set the order.
- Until a category has a photo, the site shows a cabinet drawing in its place.

**Sample photos:** files named `sample-1.jpg`, `sample-2.jpg` are stock pictures, not Creative Millwork's work, and one line under each page heading says so. That line disappears with the last sample. Add a real photo to a folder and that folder's samples stop showing. On the home page, one real project in `photos/Homepage` replaces all the samples there. Before the site goes live, set `samplePhotos` to `false` in `content.json` to hide any that are left.

**Change text and contact details:** edit `content.json`. Fill in `email`, `phone`, `area` and `instagram` near the top. Anything left empty stays hidden.

- `email` is where quote requests go. After the first request, FormSubmit sends that address a message with an activation link. Click it once and requests start arriving.
- `hero.image` and `about.image` replace the drawings with a photo, for example `"image": "shop.jpg"`.
- `allCaps`: set to `true` to show the whole site in capitals.

**Tools tab:** the job estimator and the invoice maker, behind a PIN. The PIN keeps visitors out, but this code is public, so never put private prices or client details in these files. Shop rates typed into the estimator stay on that device, and Save rates to a file moves them to another one. Estimates and invoices are saved as PDFs on your computer, and Open existing loads them back. To take the tab out of the menu, set `toolsTab` to `false` in `content.json`. The page still opens at the site address with `#tools` on the end.

**Room planners:** customers can plan a kitchen, bathroom, built-in or closet (`#quote-plan-kitchen` and so on) before filling in the quote form. Sizes are in inches and prices never show. The request then includes the plan in words, a drawing with a 3D view, and a link that loads the plan into the estimator (the PIN is still needed). `planner.js` holds the planner and `planner3d.js` the 3D view. The wood, stone, tile and floor pictures it uses are in `images/planner/`. They were made for this site, except `room.exr`, the room photo behind the light and reflections, which is a free Poly Haven picture (CC0, no credit needed).

**Estimator pictures:** `images/products` holds one picture for every product, door style, door count and material. They were made with `.github/pictures/r.py` (Blender). Products and starting prices are in `catalog.js`.

**First-time setup:** in the repository, go to Settings > Pages and set Source to GitHub Actions.

**Service pages:** each entry under `services` in `content.json` becomes its own page, such as `custom-kitchen-cabinets.html`, so it can show up on Google by itself. Change the words there. The first real photo added to a category becomes that page's main photo.

**Google and the web address:** `site.url` in `content.json` is the site's address. Change it when the site gets its own domain. The page list for Google is at `sitemap.xml`. If Google Search Console gives you a verification code, paste it into `googleVerification`.

**Dark or light:** the site opens in dark mode. To make light the default, change `data-theme="dark"` to `data-theme="light"` at the top of `index.html`.

**Quote page and home page pictures:** `images/quote` holds one stand-in picture per project type. When a category gets its first real photo, the quote page uses that instead. `images/kitchen.jpg` is the finished side of the home page slider, and the drawing in `drawings.js` is traced from it, so the two change together.

**Where the sample photos came from** (free to use under the Unsplash license):

- `images/kitchen.jpg`: https://unsplash.com/photos/fio8T7t4AY8 by ASR Design Studio
- `images/quote/other.jpg`: https://unsplash.com/photos/mVe9UcjlNic by Cameron Roberson
- `images/quote/closet.jpg`: https://unsplash.com/photos/22bEhQA7SMo by Gabriel Rosenblut
- `images/services/commercial.jpg`: https://unsplash.com/photos/WK1Cf_A7nyY by Panos Katsigiannis
- Other pictures in `images/quote`, `images/services` and `images/about.jpg` are copies of the samples below
- `Kitchens/Full Kitchens/sample-1.jpg`: https://unsplash.com/photos/-aDGbdTsBZg
- `Kitchens/Full Kitchens/sample-2.jpg`: https://unsplash.com/photos/MP0bgaS_d1c
- `Kitchens/Islands/sample-0.jpg`: https://unsplash.com/photos/i6SOaGYmNOA by Clay Banks
- `Kitchens/Islands/sample-2.jpg`: https://unsplash.com/photos/RwXneIyqxAw
- `Kitchens/Pantries/sample-1.jpg`: https://unsplash.com/photos/hYb7kbu4x7E
- `Bathrooms/Vanities/sample-1.jpg`: https://unsplash.com/photos/FPim6ZLM6fc
- `Bathrooms/Vanities/sample-2.jpg`: https://unsplash.com/photos/kSoe7EoxHIE
- `Bathrooms/Linen Cabinets/sample-1.jpg`: https://unsplash.com/photos/SQgzP2JZoOE
- `Built-ins/Bookcases/sample-1.jpg`: https://unsplash.com/photos/YbLitAY8bPA
- `Built-ins/Bookcases/sample-2.jpg`: https://unsplash.com/photos/JzrpTIuooFc
- `Built-ins/Media Walls/sample-1.jpg`: https://unsplash.com/photos/p_9w69xML7o
- `Built-ins/Media Walls/sample-2.jpg`: https://unsplash.com/photos/gH6FkQ7Y1wc
- `Built-ins/Mudrooms/sample-1.jpg`: https://unsplash.com/photos/CGZbE-Pa1S8
- `Closets/Walk-in Closets/sample-1.jpg`: https://unsplash.com/photos/9KVtDmNnFP4
- `Closets/Walk-in Closets/sample-2.jpg`: https://unsplash.com/photos/_AlyjQRrH4E
- `Closets/Wardrobes/sample-1.jpg`: https://unsplash.com/photos/SseNV6Ycb1c
- `Millwork & Trim/Wall Paneling/sample-1.jpg`: https://unsplash.com/photos/RzkCEOuRgH8
- `Millwork & Trim/Wall Paneling/sample-2.jpg`: https://unsplash.com/photos/nm7X1zv7aXw
- `Millwork & Trim/Doors & Trim/sample-1.jpg`: https://unsplash.com/photos/Sib-A61rGJA
- `Commercial/Reception Desks/sample-1.jpg`: https://unsplash.com/photos/VRoK8MxTlHY
- `Commercial/Bars & Restaurants/sample-1.jpg`: https://unsplash.com/photos/KIdkIGmYdBM
