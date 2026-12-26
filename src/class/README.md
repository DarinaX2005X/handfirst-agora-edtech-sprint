# Classes and families

A trainer makes a class, learners join with a link or a code, practise at home and decide themselves what
they show. A family or friends do the same without a trainer and go through one emergency together around
one laptop. This is the only part of the site that needs a server and a place to keep something.

| Part | What it does |
| --- | --- |
| `server/` | Makes, keeps and deletes classes. The head of `groups.ts` says who may know and do what |
| `server/store.ts` | The place where classes are kept: one SQLite database, a file on this computer and Turso on the published site |
| `server/daily.ts` | The cleaning that Vercel calls once a day |
| `server/guard.ts` | Limits, and what a request may look like |
| `sell/`, `make/`, `lead/` | The trainer: the page that explains it, making a class, looking after it |
| `door/` | The learner: joining, the own page, another device, leaving |
| `together/` | The family, and the emergency around one laptop |

## On this computer

Nothing has to be set. Classes are in the file `.data/classes.db`, which Git ignores and which makes itself.
Delete it, and all classes are gone.

## On Vercel

The published site keeps classes in a database at Turso, on its free plan Starter. As soon as Vercel gives the
site the address of that database, the site uses it, and it makes its table by itself. The functions run in
Tokyo (`regions` in `vercel.json`), next to the database and close to the first classes in Vietnam. For another
part of the world change both: the region in `vercel.json` and the one of the database.

### 1. Let the site know that it runs on Vercel

1. Open the project on vercel.com, then **Environment Variables**.
2. The box **Enable access to System Environment Variables** has to be ticked.

### 2. Make the database

1. Open **Integrations** in the sidebar of the Vercel dashboard, then **Browse Marketplace**.
2. Look for **Turso Cloud**, open it and press **Install**.
3. Choose the plan **Starter** and the region **Tokyo**, give it a name, and press **Create**.

### 3. Connect it to the site

1. Open the database (**Storage** in the sidebar), then **Projects** and **Connect Project**.
2. Choose this project and press **Connect**.

Vercel now writes `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` by itself. The token opens the database, so it
never goes into Git, a message or a picture of the screen.

### 4. Give the cleaning its secret

A class deletes itself after twelve months. For that Vercel calls a cleaning once a day, and a secret makes
sure that only Vercel can.

1. Let a password generator make 32 letters and digits, without spaces or other signs.
2. Open **Environment Variables** in the project and add one with the name `CRON_SECRET` and that password as
   its value, for **Production**.

### 5. Publish again

New variables reach the site with the next deployment: **Deployments**, the three dots beside the newest one,
**Redeploy**.

### 6. Make the first class

1. Open `/trainers/new` on the published site and make a class.
2. Open the link for learners on a phone and join with any name.
3. The name appears on the trainer's page within ten seconds. Now it works.
4. On the next day open **Observability**, **Schedules** and **Cron Jobs** in the project, then **View Logs**. The
   cleaning shows the status 204.

## What is free

| | Free | What it means here |
| --- | --- | --- |
| Reading | 500 million rows a month | A trainer's page that is open all day reads about 11,000 |
| Writing | 10 million rows a month | A class of 25 who join and show a practice writes fewer than 200 |
| Data | 5 GB | A full class takes well under 1 MB |
| Cleaning | Once a day | It runs between 19 and 20 o'clock UTC, at night in Vietnam |

When something of it is used up, classes open again with the next month, and everything in them is still there.

## When something is missing

Lessons, practices, the call, the game and the emergency around one laptop always work, because they need no
server. For classes and family groups **Logs** in the project shows the reason:

| On the page | In the log | What to do |
| --- | --- | --- |
| Classes cannot be kept here | `TURSO_DATABASE_URL is missing` | Step 3, then step 5 |
| Classes cannot be kept here | `TURSO_DATABASE_URL is not the address of a database` | Disconnect the database, connect it again, step 5 |
| That did not go through | `HTTP status 401` | The token was changed at Turso. Disconnect the database, connect it again, step 5 |
| That did not go through | `mkdir`, `ENOENT` or `EROFS` | Step 1, then step 5 |
| Classes are closed until next month | `What is free at Turso is used up for this month` | Wait for the next month, or take a paid plan |

In the log of the cleaning, 401 means that `CRON_SECRET` is missing or that step 5 has to follow, and 503 that
the database did not answer. The cleaning also keeps the database awake: Turso puts a free one to rest when
nobody has used it for 10 days, and it is woken in the dashboard of Turso with **Unarchive**.

## What is kept, and where

The first name or nickname that somebody chooses, the practices they decide to show, and the words of the
trainer. Never a picture. It lies in Tokyo, in the region of step 2.

## Settings

| Name | What it does |
| --- | --- |
| `HANDFIRST_DATA` | The folder for the file on this computer. Without it: `.data` |
| `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` | The database of the published site. Vercel sets both |
| `CRON_SECRET` | The secret of the cleaning (step 4) |

## How it is tested

`npm test` plays classes on the real database engine, in a file and over the network in the way Turso is asked:
thirty people joining at the same moment, one request sent three times, rounds written down together, an answer
that got lost, a limit that is used up, and a class whose twelve months are over.
