DROP POLICY "Reviews are viewable by everyone" ON public.reviews;
CREATE POLICY "Active reviews are viewable by everyone" ON public.reviews
  FOR SELECT TO anon, authenticated USING (is_active = true);

DROP POLICY "Experiences are viewable by everyone" ON public.private_event_experiences;
CREATE POLICY "Active experiences are viewable by everyone" ON public.private_event_experiences
  FOR SELECT TO anon, authenticated USING (is_active = true);

DROP POLICY "block links public read" ON public.workshop_question_block_links;
CREATE POLICY "block links read for visible workshops" ON public.workshop_question_block_links
  FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.workshops w WHERE w.id = workshop_question_block_links.workshop_id));

DROP POLICY "question blocks public read" ON public.workshop_question_blocks;
CREATE POLICY "question blocks read for visible workshops" ON public.workshop_question_blocks
  FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.workshop_question_block_links l WHERE l.block_id = workshop_question_blocks.id));

CREATE INDEX IF NOT EXISTS workshop_question_block_links_block_id_idx ON public.workshop_question_block_links (block_id);
CREATE INDEX IF NOT EXISTS workshop_question_block_links_workshop_id_idx ON public.workshop_question_block_links (workshop_id);
CREATE INDEX IF NOT EXISTS product_images_image_url_idx ON public.product_images (image_url);

DROP POLICY "product images read" ON storage.objects;
CREATE POLICY "product images admin read" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'product-images' AND (select public.has_role((select auth.uid()), 'admin')));

DROP POLICY "Site images readable by everyone" ON storage.objects;
CREATE POLICY "Site images in use are readable" ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (
    bucket_id = 'site-images' AND (
      public.has_role(auth.uid(), 'admin')
      OR EXISTS (SELECT 1 FROM public.product_images pi WHERE pi.image_url = objects.name)
      OR EXISTS (SELECT 1 FROM public.reviews r WHERE r.image_url = objects.name)
      OR EXISTS (SELECT 1 FROM public.workshops w WHERE w.image_url = objects.name)
      OR EXISTS (SELECT 1 FROM public.categories c WHERE c.image_url = objects.name)
      OR (
        (storage.foldername(objects.name))[1] = 'options'
        AND EXISTS (
          SELECT 1 FROM public.product_personalization_fields f
          WHERE f.product_id::text = (storage.foldername(objects.name))[2]
            AND position('"' || objects.name || '"' in f.option_images::text) > 0
        )
      )
    )
  );