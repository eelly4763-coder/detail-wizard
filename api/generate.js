export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const { name, category, features, target, extra, bg, model, tone, pages, imageBase64, imageType } = req.body;

  if (!name || !features) return res.status(400).json({ error: '제품명과 핵심 특징은 필수입니다.' });

  const pageCount = pages === 'auto' ? '제품에 최적인 4~7장을 AI가 결정' : `정확히 ${pages}장`;

  const prompt = `당신은 한국 최고의 상세페이지 기획자이자 카피라이터입니다.
${imageBase64 ? '업로드된 제품 이미지와 ' : ''}아래 정보를 바탕으로 고전환율 상세페이지를 기획해주세요.

[제품 정보]
- 제품명: ${name}
- 카테고리: ${category || '미입력'}
- 핵심 특징: ${features}
- 타겟 고객: ${target || '일반 소비자'}
- 추가 정보: ${extra || '없음'}

[기획 조건]
- 배경 스타일: ${bg}
- 모델 포함: ${model}
- 톤 앤 매너: ${tone}
- 페이지 수: ${pageCount}
- 이미지 비율: 9:16 (모바일 상세페이지 최적화)

순수 JSON만 출력하세요 (다른 텍스트 없이):
{
  "product_summary": "제품 핵심 분석 2문장",
  "total_pages": 숫자,
  "scorecard": {
    "visual_appeal": {"grade": "A/B+/B/C", "reason": "이유 15자 이내"},
    "feature_delivery": {"grade": "A/B+/B/C", "reason": "이유 15자 이내"},
    "purchase_trigger": {"grade": "A/B+/B/C", "reason": "이유 15자 이내"},
    "brand_trust": {"grade": "A/B+/B/C", "reason": "이유 15자 이내"}
  },
  "sections": [
    {
      "num": 1,
      "type": "히어로",
      "purpose": "섹션 목적 10자 이내",
      "headline": "강력한 헤드카피 15자 이내",
      "subheadline": "서브카피 25자 이내",
      "body_copy": "본문 카피 1-2문장",
      "key_points": ["포인트1", "포인트2", "포인트3"],
      "cta": "CTA 문구 8자 이내",
      "image_direction": "이미지 연출 방향 20자 이내",
      "layout_style": "레이아웃 스타일 15자 이내",
      "style_color": "색상/스타일 방향 15자 이내",
      "compliance": "주의사항 (없으면 빈 문자열)"
    }
  ],
  "final_cta": {
    "headline": "최종 CTA 헤드라인",
    "sub": "서브 문구",
    "button": "버튼 텍스트 8자 이내"
  }
}`;

  const content = imageBase64 ? [
    { type: 'image', source: { type: 'base64', media_type: imageType, data: imageBase64 } },
    { type: 'text', text: prompt }
  ] : prompt;

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 3000,
        messages: [{ role: 'user', content }]
      })
    });

    if (!response.ok) {
      const err = await response.json();
      return res.status(response.status).json({ error: err.error?.message || 'API 오류' });
    }

    const data = await response.json();
    const raw = data.content?.[0]?.text || '';
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) return res.status(500).json({ error: '응답 파싱 실패' });

    const result = JSON.parse(match[0]);
    return res.status(200).json(result);
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
