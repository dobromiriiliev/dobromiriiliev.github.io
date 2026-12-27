-- Run in a fresh SQLite database. Counts refer to displayed tokens.
-- Source https://github.com/dobromiriiliev/token-use-harness/blob/12fb3bf/docs/benchmark.md
-- Only independent sessions enter the combined total. The filter is constant.
CREATE TEMP TABLE replay(
    session_id INTEGER PRIMARY KEY, results INTEGER, baseline_est INTEGER,
    prior INTEGER, current_release INTEGER
);
INSERT INTO replay VALUES
    (1,814,1060182,777483,761195), (2,754,787751,570416,560762);
CREATE TEMP TABLE changes(step INTEGER PRIMARY KEY, family TEXT, delta INTEGER);
INSERT INTO changes VALUES
    (1,'References',5594),(2,'History',1628),(3,'Matching',3870),
    (4,'Phrases',3486),(5,'Matching',4766),(6,'Matching',6099),(7,'Phrases',499);

CREATE TEMP VIEW comparison AS
SELECT sum(results) AS results, sum(prior)-sum(current_release) AS saved,
       round(100.0*(sum(prior)-sum(current_release))/nullif(sum(prior),0),2) AS release_pct,
       round(100.0*(sum(baseline_est)-sum(current_release))/nullif(sum(baseline_est),0),2) AS combined_pct
FROM replay;
SELECT * FROM comparison;
-- Attribution is sensitive to the order of the changes.
SELECT family, count(*) AS steps, sum(delta) AS tokens_saved,
       round(100.0*sum(delta)/nullif((SELECT saved FROM comparison),0),1) AS share_pct
FROM changes GROUP BY family ORDER BY tokens_saved DESC;
-- Any nonzero gap requires investigation.
SELECT saved - (SELECT sum(delta) FROM changes) AS unexplained FROM comparison;
