# How "Mimic me" learns

Kitty copies what you're doing: typing on a laptop while you work, reading a book while you study, scrolling a phone while you browse, watching along with your videos. Instead of fixed keyword rules, she uses a small on-device machine-learning model that knows **when it is unsure**, asks you in those moments, and learns from your answers.

Everything runs inside the app in plain JavaScript (no libraries, no network).

## 1. What she observes (once a second)

| Signal | Feature |
|---|---|
| Front app name and window title | words, hashed into 512 buckets ("hashing trick") |
| Keyboard vs. mouse | share of the last 10 s with input but no cursor movement / with cursor movement |
| Idle time | seconds since last input, scaled to 0–1 |
| App switching | number of app switches in the last minute |
| Time of day | sine and cosine of the hour |

Window titles are **never stored**. Saved examples contain only bucket numbers and the numeric features above.

## 2. The model: a small ensemble

Kitty predicts one of four classes (**studying, working, browsing, watching**) with multinomial logistic regression trained online by stochastic gradient descent (L2-regularised).

She keeps **5 copies** of the model. Each training example is shown to each copy a random number of times drawn from Poisson(1). This is an online bootstrap, so the copies see slightly different data. The final probability is the average of the five. When they disagree (high spread on the top class), that is a sign of *model* uncertainty, in the spirit of deep ensembles.

## 3. Knowing when she's unsure: conformal prediction

Every time you answer Kitty, she first records how surprised she would have been, the score `1 − p(your answer)`, **before** learning from it. These scores form a calibration set.

For a new moment she builds a *prediction set*: every class whose score would be below the 90th-percentile calibration score (split conformal prediction, target coverage 90%).

- **One class in the set** (and the ensemble agrees) → she's sure, and she takes the matching pose.
- **Two or more classes** → she stays neutral. If that lasts about 20 seconds, she asks a question built from exactly the classes she's torn between, e.g. *"Are you studying or watching something?"* She asks at most once every 10 minutes and never while your focus timer runs.

Until she has 10 answers, she uses a simple fallback: sure if the top class is at least 60%.

## 4. How she learns

- **Weak labels.** The old keyword rules ("Visual Studio Code" → working, "YouTube" → watching…) still exist, but only as soft, low-weight training signals. They give her a head start, and the model then generalises to apps the rules don't know, using behaviour features too.
- **Your answers.** Strong labels, from the question bubble or from **Teach Kitty → I'm studying / working / browsing / watching** in her menu. Each answer is stored (last 400) and replayed to retrain the model every time Kitty starts.
- **Active learning.** Because she only asks when she's uncertain, each question gives her the most useful new information.

## 5. Try it

- Right-click Kitty → **Teach Kitty → What do you think I'm doing?** shows her guess and how sure she is (*"I'm 82% sure you're studying!"*), or the classes she's torn between.
- **Teach Kitty → How much have you learned?** shows how many answers she has learned from.

## Possible next steps

- Evaluate the coverage on real usage: does the true answer fall inside her prediction set about 90% of the time?
- Compare against the keyword-only baseline on a small labelled week of data.
- A user study: does a companion that mirrors you change focus time?
