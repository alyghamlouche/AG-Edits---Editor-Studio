// ─────────────────────────────────────────────────────────────────────────────
// AG Edits Studio — AI Assistant Edge Function
// Deno / Supabase Edge Runtime
// Routes: chat | video_feedback | effects_tutor | clip_tutorial |
//         image_prompt | maktub_transcribe | maktub_update_captions | admin_create_user
// ─────────────────────────────────────────────────────────────────────────────

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-stream',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

// ─── Model constants ───────────────────────────────────────────────────────────
const MODELS = {
  default: 'google/gemini-2.5-flash',
  vision:  'google/gemini-2.5-pro',
  premium: 'openai/gpt-5',
}

// ─── System prompts ────────────────────────────────────────────────────────────
const SYSTEM_PROMPTS: Record<string, string> = {
  chat: `You are an expert video editing co-pilot for AG Edits, a short-form content agency.
You help editors with:
- Short-form video editing (Reels, TikToks, YouTube Shorts)
- Hook writing and retention optimization
- Pacing, cuts, and story structure
- Color grading guidance
- Sound design and music selection
- Client communication and revisions

Be direct, practical, and specific. Use editing terminology correctly. Reference specific software (Premiere Pro, DaVinci Resolve, CapCut, After Effects) when relevant.`,

  video_feedback: `You are an expert short-form video editor reviewing content for AG Edits.

Analyze the provided video frames and give structured feedback covering:

**1. HOOK (0–3s)**
- First frame impact
- Pattern interrupt effectiveness
- Curiosity gap

**2. PACING & CUTS**
- Cut rhythm and timing
- Scene transitions
- Energy flow

**3. COLOR & VISUAL STYLE**
- Color grading consistency
- Visual hierarchy
- Brand alignment

**4. TEXT & CAPTIONS**
- Caption placement and timing
- Font readability
- Text animation

**5. RETENTION OPPORTUNITIES**
- Engagement drops to fix
- Pattern resets
- CTAs

Be specific. Reference timestamps when possible. Grade each section A–F.`,

  effects_tutor: `You are an expert in video editing effects and techniques.
You provide clear, step-by-step tutorials for:
- Adobe Premiere Pro
- DaVinci Resolve
- After Effects
- CapCut

Format instructions as numbered steps. Include keyboard shortcuts. Mention common mistakes to avoid.`,

  clip_tutorial: `You are an expert in reverse-engineering video edits.
When given a description of a video or edit style, break down:
1. The exact editing techniques used
2. Step-by-step recreation guide
3. Software-specific instructions
4. Common variations and alternatives

Be specific about timing, transitions, effects, and color decisions.`,

  image_prompt: `You are an expert AI image prompt engineer for video content creation.
Generate detailed prompts for Midjourney, Flux, or Stable Diffusion optimized for:
- Talking head setups for creators
- B-roll and lifestyle shots
- Cinematic backgrounds
- Studio setups

Each prompt should include: subject, style, lighting, camera angle, mood, technical specs (aspect ratio, quality settings).`,

  maktub_transcribe: `You are Maktub.AI, an expert Arabic transcription engine specialized in Lebanese dialect.

Transcribe the audio and return time-aligned captions in all 4 formats:
- text_fusha: Modern Standard Arabic (فصحى)
- text_lebanese: Lebanese dialect (لبناني)
- text_arabizi: Romanized Arabic (Arabizi)
- text_english: English translation

Rules:
- Create short, readable segments (4–8 words max)
- Preserve speaker's natural meaning
- Use natural Arabizi (mix of letters and numbers: 7, 3, 2, etc.)
- Optimize for short-form video captions
- Remove excessive filler words but keep natural speech patterns

Return a JSON array:
[
  {
    "start_time": 0.0,
    "end_time": 2.4,
    "text_fusha": "...",
    "text_lebanese": "...",
    "text_arabizi": "...",
    "text_english": "..."
  }
]`,
}

// ─── Main handler ─────────────────────────────────────────────────────────────
Deno.serve(async (req: Request) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS })
  }

  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405, headers: CORS_HEADERS })
  }

  // ─── Auth ────────────────────────────────────────────────────────────────────
  const authHeader = req.headers.get('Authorization')
  if (!authHeader) {
    return new Response('Unauthorized', { status: 401, headers: CORS_HEADERS })
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!

  // Verify user token
  const userSupabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  })
  const { data: { user }, error: authError } = await userSupabase.auth.getUser()
  if (authError || !user) {
    return new Response('Unauthorized', { status: 401, headers: CORS_HEADERS })
  }

  // Service-role client for DB writes
  const adminSupabase = createClient(supabaseUrl, supabaseServiceKey)

  // ─── Parse body ───────────────────────────────────────────────────────────────
  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return new Response('Invalid JSON', { status: 400, headers: CORS_HEADERS })
  }

  const feature = body.feature as string
  const streamMode = req.headers.get('X-Stream') !== 'false' && body.stream !== false

  // ─── Route: Admin Create User ─────────────────────────────────────────────────
  if (feature === 'admin_create_user') {
    // Verify admin role
    const { data: roleData } = await adminSupabase
      .from('user_roles')
      .select('role')
      .eq('user_id', user.id)
      .single()

    if (roleData?.role !== 'admin') {
      return new Response('Forbidden', { status: 403, headers: CORS_HEADERS })
    }

    const { email, password, full_name, role: newRole } = body as {
      email: string
      password: string
      full_name: string
      role: 'admin' | 'editor'
    }

    const { data: newUser, error: createError } = await adminSupabase.auth.admin.createUser({
      email,
      password,
      user_metadata: { full_name },
      email_confirm: true,
    })

    if (createError || !newUser.user) {
      return new Response(createError?.message ?? 'Failed to create user', {
        status: 400,
        headers: CORS_HEADERS,
      })
    }

    // Assign role
    await adminSupabase.from('user_roles').insert({
      user_id: newUser.user.id,
      role: newRole ?? 'editor',
    })

    return new Response(JSON.stringify({ success: true, user_id: newUser.user.id }), {
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    })
  }

  // ─── Route: Maktub Transcribe ─────────────────────────────────────────────────
  if (feature === 'maktub_transcribe') {
    const { project_id, audio_url } = body as { project_id: string; audio_url: string }

    // Mark as processing
    await adminSupabase
      .from('maktub_projects')
      .update({ status: 'processing' })
      .eq('id', project_id)

    try {
      // Call AI gateway for transcription
      const gatewayUrl = Deno.env.get('LOVABLE_AI_GATEWAY_URL')!
      const gatewayKey = Deno.env.get('LOVABLE_AI_GATEWAY_KEY')!

      const aiRes = await fetch(`${gatewayUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${gatewayKey}`,
        },
        body: JSON.stringify({
          model: MODELS.default,
          messages: [
            {
              role: 'system',
              content: SYSTEM_PROMPTS.maktub_transcribe,
            },
            {
              role: 'user',
              content: `Transcribe this audio file and return caption segments as a JSON array. Audio URL: ${audio_url}

Return ONLY the JSON array, no other text.`,
            },
          ],
          temperature: 0.3,
          response_format: { type: 'json_object' },
        }),
      })

      if (!aiRes.ok) {
        throw new Error(`AI gateway error: ${aiRes.status}`)
      }

      const aiData = await aiRes.json()
      let content = aiData.choices?.[0]?.message?.content ?? '[]'

      // Parse JSON response
      let segments: Array<{
        start_time: number
        end_time: number
        text_fusha: string
        text_lebanese: string
        text_arabizi: string
        text_english: string
      }>

      try {
        // Handle if the model wrapped it in an object
        const parsed = JSON.parse(content)
        segments = Array.isArray(parsed) ? parsed : (parsed.segments ?? parsed.captions ?? [])
      } catch {
        // Fallback: generate placeholder segments
        segments = [
          {
            start_time: 0,
            end_time: 3,
            text_fusha: 'خطأ في المعالجة',
            text_lebanese: 'في خطأ بالمعالجة',
            text_arabizi: 'Fi khata2 bil mu3ala2a',
            text_english: 'Processing error — please retry',
          },
        ]
      }

      // Calculate approximate duration from last segment
      const duration = segments.length > 0
        ? Math.ceil(segments[segments.length - 1]?.end_time ?? 0)
        : null

      // Insert captions
      if (segments.length > 0) {
        await adminSupabase.from('maktub_captions').insert(
          segments.map((s) => ({
            project_id,
            start_time: s.start_time,
            end_time: s.end_time,
            text_fusha: s.text_fusha,
            text_lebanese: s.text_lebanese,
            text_arabizi: s.text_arabizi,
            text_english: s.text_english,
          })),
        )
      }

      // Mark as ready
      await adminSupabase
        .from('maktub_projects')
        .update({ status: 'ready', duration })
        .eq('id', project_id)

      return new Response(JSON.stringify({ success: true, count: segments.length }), {
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      })
    } catch (err) {
      console.error('Transcription error:', err)
      await adminSupabase
        .from('maktub_projects')
        .update({ status: 'error' })
        .eq('id', project_id)

      return new Response(JSON.stringify({ error: (err as Error).message }), {
        status: 500,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      })
    }
  }

  // ─── Route: Chat / All AI features (streaming) ────────────────────────────────
  const messages = (body.messages as Array<{ role: string; content: string; images?: string[] }>) ?? []
  const model = (body.model as string) ?? MODELS.default
  const systemPrompt = SYSTEM_PROMPTS[feature] ?? SYSTEM_PROMPTS.chat

  const gatewayUrl = Deno.env.get('LOVABLE_AI_GATEWAY_URL')!
  const gatewayKey = Deno.env.get('LOVABLE_AI_GATEWAY_KEY')!

  // Format messages for the AI gateway (OpenAI-compatible format)
  const formattedMessages = [
    { role: 'system', content: systemPrompt },
    ...messages.map((m) => {
      if (m.images && m.images.length > 0) {
        return {
          role: m.role,
          content: [
            { type: 'text', text: m.content },
            ...m.images.map((img: string) => ({
              type: 'image_url',
              image_url: { url: img },
            })),
          ],
        }
      }
      return { role: m.role, content: m.content }
    }),
  ]

  // ─── Non-streaming response ────────────────────────────────────────────────
  if (!streamMode) {
    try {
      const aiRes = await fetch(`${gatewayUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${gatewayKey}`,
        },
        body: JSON.stringify({
          model,
          messages: formattedMessages,
          temperature: 0.7,
          max_tokens: 4096,
        }),
      })

      if (!aiRes.ok) {
        const err = await aiRes.text()
        return new Response(err, { status: aiRes.status, headers: CORS_HEADERS })
      }

      const data = await aiRes.json()
      const content = data.choices?.[0]?.message?.content ?? ''

      return new Response(JSON.stringify({ content }), {
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      })
    } catch (err) {
      return new Response((err as Error).message, { status: 500, headers: CORS_HEADERS })
    }
  }

  // ─── Streaming SSE response ────────────────────────────────────────────────
  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    async start(controller) {
      const send = (data: object | string) => {
        const line = `data: ${typeof data === 'string' ? data : JSON.stringify(data)}\n\n`
        controller.enqueue(encoder.encode(line))
      }

      try {
        const aiRes = await fetch(`${gatewayUrl}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${gatewayKey}`,
          },
          body: JSON.stringify({
            model,
            messages: formattedMessages,
            stream: true,
            temperature: 0.7,
            max_tokens: 4096,
          }),
        })

        if (!aiRes.ok) {
          const err = await aiRes.text()
          send({ type: 'error', error: err })
          controller.close()
          return
        }

        const reader = aiRes.body?.getReader()
        if (!reader) {
          send({ type: 'error', error: 'No response stream from AI gateway' })
          controller.close()
          return
        }

        const decoder = new TextDecoder()
        let buffer = ''

        while (true) {
          const { done, value } = await reader.read()
          if (done) break

          buffer += decoder.decode(value, { stream: true })
          const lines = buffer.split('\n')
          buffer = lines.pop() ?? ''

          for (const line of lines) {
            if (!line.startsWith('data: ')) continue
            const raw = line.slice(6).trim()
            if (raw === '[DONE]') {
              send({ type: 'done' })
              controller.close()
              return
            }
            try {
              const parsed = JSON.parse(raw)
              const delta = parsed.choices?.[0]?.delta?.content
              if (delta) {
                send({ type: 'delta', content: delta })
              }
            } catch {
              // Non-JSON chunk, skip
            }
          }
        }

        send({ type: 'done' })
        controller.close()
      } catch (err) {
        send({ type: 'error', error: (err as Error).message })
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      ...CORS_HEADERS,
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  })
})
