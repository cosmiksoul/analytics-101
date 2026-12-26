-- Keep the existing counter types, periods and permissions. Only TEAM 1.1–6.3 is new.
alter table a101_usage.counts
  drop constraint counts_check1,
  add constraint counts_metric_lesson_check check (
    (metric in ('day','month','reach1','reach3','reach5','reach10','reach20','reach50') and lesson = '')
    or (metric in ('open','end','done') and (
      lesson ~ '^(da|bi|de|ml|ai)-([1-9]|1[0-6])-[1-6]$'
      or lesson ~ '^team-[1-6]-[1-3]$'
    ))
  );
