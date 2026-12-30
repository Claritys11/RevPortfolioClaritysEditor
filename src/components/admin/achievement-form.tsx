"use client";

import { useState } from "react";
import { COMPETITION_LEVELS } from "@/lib/achievements";
import { Field } from "@/components/admin/field";
import { useFormAction } from "@/components/admin/use-form-action";
import { CertificateField } from "@/components/admin/certificate-field";
import { ProofScoreField } from "@/components/admin/proof-score-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { saveAchievement } from "@/lib/admin/actions/achievements";

type Initial = {
  id?: string;
  expectedHash?: string;
  title?: string | null;
  issuer?: string | null;
  level?: string | null;
  description?: string | null;
  imageUrl?: string | null;
  date?: string | null;
  proofScore?: number | null;
  documentUrl?: string | null;
};

export function AchievementForm({ initial = {} }: { initial?: Initial }) {
  const [state, action, pending] = useFormAction(saveAchievement);
  const [uploading, setUploading] = useState(false);
  const f = state.fields ?? {};
  return (
    <form onSubmit={uploading ? (event) => event.preventDefault() : action} className="grid max-w-2xl gap-6">
      {initial.id && <input type="hidden" name="id" value={initial.id} />}
      <input type="hidden" name="expectedHash" value={initial.expectedHash ?? ""} />
      <Field label="Title" name="title" error={f.title}>
        <Input id="title" name="title" defaultValue={initial.title ?? ""} required />
      </Field>
      <div className="grid gap-6 md:grid-cols-2">
        <Field label="Issuer" name="issuer" error={f.issuer}>
          <Input id="issuer" name="issuer" defaultValue={initial.issuer ?? ""} />
        </Field>
        <Field label="Competition level" name="level" error={f.level}>
          <select name="level" defaultValue={initial.level ?? ""} className="h-9 rounded-md border bg-background px-3 text-sm">
            <option value="">No level specified</option>
            {COMPETITION_LEVELS.map((level) => <option key={level}>{level}</option>)}
          </select>
        </Field>
        <Field label="Date" name="date" error={f.date}>
          <Input id="date" name="date" type="date" defaultValue={initial.date ?? ""} />
        </Field>
        <Field label="Proof score (0–10)" name="proofScore" hint="7+ shows largest, 4–6 large, 0–3 normal." error={f.proofScore}>
          <ProofScoreField defaultValue={initial.proofScore} />
        </Field>
      </div>
      <Field label="Public description (optional)" name="description" error={f.description}>
        <Textarea id="description" name="description" rows={4} defaultValue={initial.description ?? ""} />
      </Field>
      <Field label="Certificate (image or PDF)" name="imageUrl" hint="PDFs up to 100 MB are converted locally. Only page 1 is uploaded as WebP. Images up to 30 MB." error={f.imageUrl}>
        <CertificateField onBusy={setUploading} defaultImage={initial.imageUrl} defaultDocument={initial.documentUrl} />
      </Field>
      {state.message && <p className="text-sm text-destructive">{state.message}</p>}
      <Button type="submit" disabled={pending || uploading} className="w-fit">
        {pending ? "Saving…" : "Save achievement"}
      </Button>
    </form>
  );
}
