# ASHU.OS | Ashutosh Roy

[Visit the live portfolio](https://ashu1021-portfolio.persistentalpaca128.chatgpt.site/) · [Download my résumé](https://ashu1021-portfolio.persistentalpaca128.chatgpt.site/Ashutosh-Roy-Resume.pdf)

An AI and machine learning student portfolio with a rotating neural sphere, three project demos, an interactive skills map and a one-page résumé.

## Preview in VS Code

1. If you downloaded the ZIP, extract it first. Use **File → Open Folder** and choose **AshuOS**, the folder containing `index.html`.
2. Press **Ctrl+Shift+B** to start the included preview task with Python 3.
3. Open [the local preview](http://127.0.0.1:8000/). Save changes and refresh the browser. Press **Ctrl+C** in the terminal to stop the server.

On Windows, you can also run `py -m http.server 8000 --bind 127.0.0.1` in this folder. For a quick preview without Python, open `index.html` in a browser. No packages or API keys are required.

## Try the interactions

1. Open the preview in a fresh private window. The first visit shows a short boot sequence. Press **Esc** or **Skip**, then refresh to check that it stays dismissed. It also skips when reduced motion is enabled or storage is blocked.
2. Move the pointer over the hero, drag the neural sphere, or rotate it with the arrow keys. Space pauses rotation. Select a glowing skill with a click, tap, or **Tab** and **Enter**. Try **pandas** for Missing Marks, then clear the skill filter to show every project.
3. Scroll to watch the progress line and the first entrance of each section. The effects pause off screen. The site uses the device’s reduced motion setting.
4. Hover over project cards with a mouse or use **Tab**. **Demo** opens the project and **Code** opens its source. The DevScope source link points to the GitHub version.
5. Select **How it thinks** on Nearest Neighbors. Move the white point or change the neighbor count and compare the pipeline with the live vote. Collapse and reopen the explanation to replay it.
6. Press **Ctrl+K** or the Terminal button and enter `help`. Type `pro`, press **Tab**, then press **Enter** for projects. Try `skills`, `resume` and `contact`. Use **↑** and **↓** for history. The terminal only handles portfolio commands.
7. Scroll down and select the sparkle icon in the header. **Ask AI** uses local TF-IDF text matching to select a saved answer. Questions stay in the browser.

## Data and editing

- `index.html` holds the profile, contact and projects. `style.css` controls the layout and both themes. `core.js` draws the neural sphere.
- `app.js` contains skill descriptions, assistant answers, navigation and public GitHub data requests. The monitor counts distinct primary languages reported by GitHub and repositories whose latest push falls in the last 90 days. It reads up to 500 public repositories. Run `stats` in the terminal for stars and followers.
- `snapshot.js` contains the saved counts and the dated contribution calendar. Refreshing updates repository statistics only. GitHub rate limits or connectivity issues can leave saved values on screen.
- `experiments.js` implements the classifier with 84 simulated training points and 60 separate test points. It also shows the effect of mean imputation using the [student records example](https://github.com/Ashu1021/Python-Coding-Tasks/blob/main/task_2.py).
- `devscope.html` is the portable [DevScope 2.0](https://github.com/Ashu1021/-DevScope-GitHub-Profile-Analyzer/tree/main/v2) demo. Live profile lookups need internet access. The bundled comparison view includes the local project changes.
- Replace `Ashutosh-Roy-Resume.pdf` with a revised PDF under the same name to update every download link.

The included font and icon licenses cover Inter, Space Grotesk, JetBrains Mono, Lucide and Simple Icons.
