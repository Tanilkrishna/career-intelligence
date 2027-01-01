-- Server-only schema. Do not add career to the PostgREST exposed schemas.
create schema if not exists career;
revoke all on schema career from public;
do $$
declare t text;
begin
  foreach t in array array['users','skills','jobrequirements','projects','jobroles','questions',
      'userprojects','userskills','careerprofiles','careerscores','assessmentresults',
      'analysisjobs','chatsessions','hiringjobs','hiringreviews','hiringaudits','socialflows']
  loop
    execute format('create table if not exists career.%I (
      id text primary key, doc jsonb not null,
      check (jsonb_typeof(doc) = ''object'' and doc ? ''_id'' and doc->>''_id'' is not null and id = doc->>''_id'')
    )',t);
    execute format('alter table career.%I enable row level security',t);
    execute format('revoke all on career.%I from public',t);
  end loop;
  foreach t in array array['userprojects','userskills','careerprofiles','careerscores',
    'assessmentresults','analysisjobs','chatsessions']
  loop
    execute format('alter table career.%I add column if not exists user_id text generated always as (doc->>''userId'') stored not null references career.users(id) deferrable initially deferred',t);
    execute format('create index if not exists %I on career.%I (user_id)',t||'_owner',t);
  end loop;
end $$;
alter table career.users add column if not exists email text generated always as (lower(doc->>'email')) stored not null unique;
alter table career.users add constraint valid_access check (doc->>'accessRole' in ('candidate','recruiter','admin'));
create unique index users_social on career.users ((doc->>'socialId'));
create unique index users_github on career.users ((doc->>'githubId'));
create unique index users_username on career.users ((doc->>'username'));
create unique index skills_name on career.skills ((doc->>'name'));
create unique index projects_title on career.projects ((doc->>'title'));
create unique index requirements_role on career.jobrequirements ((doc->>'role'));
create unique index roles_name on career.jobroles ((doc->>'roleName'));
create unique index profiles_owner on career.careerprofiles (user_id);
create unique index scores_owner on career.careerscores (user_id);
create unique index assessments_owner on career.assessmentresults (user_id);
alter table career.userskills add column skill_id text generated always as (doc->>'skillId') stored not null references career.skills(id) deferrable initially deferred;
create unique index skill_owner on career.userskills(user_id, skill_id);
create index question_skill on career.questions ((doc->>'skillId'), (doc->>'level'));
create index jobs_status on career.analysisjobs ((doc->>'status'), (doc->>'createdAt'));
create unique index active_scan on career.analysisjobs(user_id) where doc->>'status'='running' and doc ? 'leaseToken';
alter table career.hiringreviews
 add column recruiter_id text generated always as (doc->>'recruiter') stored references career.users(id) deferrable initially deferred,
 add column candidate_id text generated always as (doc->>'candidate') stored references career.users(id) deferrable initially deferred,
 add column job_id text generated always as (doc->>'job') stored references career.hiringjobs(id) deferrable initially deferred;
create unique index invitation on career.hiringreviews(recruiter_id,(doc->>'version'),candidate_id,job_id);
create index review_candidate on career.hiringreviews(candidate_id);
create index flow_expiry on career.socialflows ((doc->>'expires'));
create index review_expiry on career.hiringreviews ((doc->>'expires'));
create index audit_expiry on career.hiringaudits ((doc->>'at'));
create table career.schema_version (version integer primary key);
alter table career.schema_version enable row level security;
insert into career.schema_version values (1);
