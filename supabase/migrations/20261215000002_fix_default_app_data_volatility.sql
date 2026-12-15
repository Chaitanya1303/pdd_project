-- Fix volatility on public.default_app_data() because it calls now()
create or replace function public.default_app_data(user_name text default '')
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'user', jsonb_build_object(
      'name', coalesce(user_name, ''),
      'memberSince', to_char(now(), 'FMMonth YYYY'),
      'streak', 0
    ),
    'analysisResults', jsonb_build_object(
      'skinAnalysis', null,
      'hairAnalysis', null,
      'lastAnalyzedAt', null,
      'skinAnswers', '[]'::jsonb,
      'hairAnswers', '[]'::jsonb
    ),
    'nutritionLog', jsonb_build_object(
      'breakfast', '[]'::jsonb,
      'lunch', '[]'::jsonb,
      'dinner', '[]'::jsonb,
      'snacks', '[]'::jsonb
    ),
    'nutritionInsights', null,
    'reports', jsonb_build_object(
      'glowScoreHistory', '[]'::jsonb,
      'triggerHistory', '[]'::jsonb,
      'productLog', '[]'::jsonb,
      'savedReports', '[]'::jsonb
    ),
    'products', '[]'::jsonb,
    'dailyLog', jsonb_build_object(
      'sleep', 7,
      'stress', 2,
      'water', 4,
      'food', '[]'::jsonb,
      'productsUsed', '[]'::jsonb
    ),
    'activity', '[]'::jsonb,
    'achievements', '[]'::jsonb,
    'logDays', '[]'::jsonb
  );
$$;
