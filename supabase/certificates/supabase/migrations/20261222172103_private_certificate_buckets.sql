-- Certificate assets are accessed by the protected backend only.
insert into storage.buckets (id, name, public)
values
  ('certificate-templates', 'certificate-templates', false),
  ('certificate-pdfs', 'certificate-pdfs', false);
