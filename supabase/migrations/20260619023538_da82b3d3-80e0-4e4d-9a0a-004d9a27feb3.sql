
-- Users can upload to screenshots/<their-uid>/*
CREATE POLICY "users upload own screenshots" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'payment-assets'
    AND (storage.foldername(name))[1] = 'screenshots'
    AND (storage.foldername(name))[2] = auth.uid()::text
  );

CREATE POLICY "users read own screenshots" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'payment-assets'
    AND (
      ((storage.foldername(name))[1] = 'screenshots' AND (storage.foldername(name))[2] = auth.uid()::text)
      OR (storage.foldername(name))[1] = 'qr'
      OR public.has_role(auth.uid(), 'admin')
    )
  );

CREATE POLICY "admins manage qr" ON storage.objects
  FOR ALL TO authenticated
  USING (bucket_id = 'payment-assets' AND public.has_role(auth.uid(), 'admin'))
  WITH CHECK (bucket_id = 'payment-assets' AND public.has_role(auth.uid(), 'admin'));
