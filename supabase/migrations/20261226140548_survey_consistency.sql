-- Старые анкеты оставляем без изменений. NOT VALID проверяет новые записи
-- и не заставляет приписывать ответ тем, кому раньше задавали лишний вопрос.
alter table public.a101_survey
  drop constraint a101_survey_payment_check,
  drop constraint a101_survey_motivator_check,
  drop constraint a101_survey_check2,
  add constraint a101_survey_payment_check
    check (payment in ('month','once','unknown_price','free','unsure','no_interest')),
  add constraint a101_survey_motivator_check
    check (motivator in ('goal','routine','feedback','deadline','group','money','interest','none','other','not_applicable')),
  add constraint a101_survey_paid_priority
    check ((priority is null) = (payment in ('free','unsure','no_interest'))),
  add constraint a101_survey_interest
    check ((cardinality(useful) = 0) = (payment = 'no_interest')) not valid,
  add constraint a101_survey_experience
    check (((last_free = 'never' and last_paid = 'never') = (motivator = 'not_applicable'))
           and not (last_paid = 'never' and motivator = 'money')) not valid;
