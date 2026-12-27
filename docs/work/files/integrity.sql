-- SQLite. The included Python script loads both input tables.
CREATE VIEW joined AS
SELECT i.*,r.confirmed,r.enforced,r.first_min,r.escalated,r.closed_min
FROM incidents i JOIN reviews r USING(ticket);

CREATE VIEW daily AS
WITH opened AS (
  SELECT day,week,region,product,CAST(opened_min/1440 AS INT) AS d,
    COUNT(*) AS n,SUM(confirmed) AS violations,
    SUM(confirmed=0 AND enforced=1) AS fp,SUM(confirmed=enforced) AS agree,
    SUM(first_min<=30) AS ontime,SUM(escalated) AS escalations,
    SUM(closed_min-opened_min) AS resolution_min
  FROM joined GROUP BY day,week,region,product
), closed AS (
  SELECT region,product,CAST(closed_min/1440 AS INT) AS d, COUNT(*) AS outflow
  FROM joined GROUP BY region,product,CAST(closed_min/1440 AS INT)
)
SELECT day,week,region,product,n,violations,fp,agree,ontime,escalations,resolution_min,n AS inflow,
  COALESCE(outflow,0) AS outflow
FROM opened LEFT JOIN closed USING(region,product,d)
ORDER BY day,region,product;

CREATE VIEW trend AS
WITH cohorts AS (
  SELECT week,region,product,SUM(n) AS cases,SUM(fp) AS errors,
    SUM(n-violations) AS negatives,100.0*SUM(fp)/NULLIF(SUM(n-violations),0) AS fpr,
    SUM(inflow-outflow) AS net
  FROM daily GROUP BY week,region,product
)
SELECT week,region,product,cases,errors,negatives,ROUND(fpr,2) AS fpr_pct,
  ROUND(fpr-LAG(fpr) OVER w,2) AS change_pp, SUM(net) OVER w AS open_at_week_end
FROM cohorts WINDOW w AS (PARTITION BY region,product ORDER BY week)
ORDER BY week,region,product;

CREATE VIEW themes AS
SELECT week,region,product,reason,COUNT(*) AS n,SUM(confirmed) AS violations,
  SUM(enforced=1 AND confirmed=0) AS false_positives
FROM joined GROUP BY week,region,product,reason ORDER BY week,region,product,reason;
