-- Add new columns for scheduling functionality
ALTER TABLE daily_tasks 
ADD COLUMN IF NOT EXISTS task_type TEXT CHECK (task_type IN ('one-time', 'recurring', 'scheduled')) DEFAULT 'one-time',
ADD COLUMN IF NOT EXISTS recurrence_pattern TEXT CHECK (recurrence_pattern IN ('daily', 'weekdays', 'weekends', 'weekly', 'monthly')) DEFAULT NULL,
ADD COLUMN IF NOT EXISTS scheduled_date DATE DEFAULT NULL,
ADD COLUMN IF NOT EXISTS is_template BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS original_task_id UUID DEFAULT NULL;

-- Create index for better performance on new columns
CREATE INDEX IF NOT EXISTS idx_daily_tasks_task_type ON daily_tasks(task_type);
CREATE INDEX IF NOT EXISTS idx_daily_tasks_scheduled_date ON daily_tasks(scheduled_date);
CREATE INDEX IF NOT EXISTS idx_daily_tasks_is_template ON daily_tasks(is_template);

-- Update the cleanup function to handle recurring tasks
CREATE OR REPLACE FUNCTION cleanup_and_reset_daily_tasks()
RETURNS void AS $$
BEGIN
  -- Delete old one-time and scheduled tasks
  DELETE FROM daily_tasks 
  WHERE task_date < CURRENT_DATE 
  AND task_type IN ('one-time', 'scheduled')
  AND is_template = FALSE;
  
  -- Reset recurring tasks for the new day
  UPDATE daily_tasks 
  SET completed = FALSE, 
      task_date = CURRENT_DATE,
      updated_at = NOW()
  WHERE task_type = 'recurring' 
  AND task_date < CURRENT_DATE
  AND is_template = FALSE;
  
  -- Create new instances of scheduled tasks for today
  INSERT INTO daily_tasks (title, description, priority, task_type, scheduled_date, task_date, original_task_id)
  SELECT 
    title, 
    description, 
    priority, 
    'scheduled',
    scheduled_date,
    CURRENT_DATE,
    id
  FROM daily_tasks 
  WHERE task_type = 'scheduled' 
  AND is_template = TRUE
  AND scheduled_date = CURRENT_DATE
  AND NOT EXISTS (
    SELECT 1 FROM daily_tasks dt2 
    WHERE dt2.original_task_id = daily_tasks.id 
    AND dt2.task_date = CURRENT_DATE
  );
END;
$$ LANGUAGE plpgsql;

-- Function to create recurring task instances for today
CREATE OR REPLACE FUNCTION create_recurring_task_instances()
RETURNS void AS $$
DECLARE
  recurring_task RECORD;
  should_create BOOLEAN;
BEGIN
  FOR recurring_task IN 
    SELECT * FROM daily_tasks 
    WHERE task_type = 'recurring' 
    AND is_template = TRUE
  LOOP
    should_create := FALSE;
    
    -- Check if we should create this recurring task today
    CASE recurring_task.recurrence_pattern
      WHEN 'daily' THEN
        should_create := TRUE;
      WHEN 'weekdays' THEN
        should_create := EXTRACT(DOW FROM CURRENT_DATE) BETWEEN 1 AND 5;
      WHEN 'weekends' THEN
        should_create := EXTRACT(DOW FROM CURRENT_DATE) IN (0, 6);
      WHEN 'weekly' THEN
        should_create := EXTRACT(DOW FROM CURRENT_DATE) = EXTRACT(DOW FROM recurring_task.created_at);
      WHEN 'monthly' THEN
        should_create := EXTRACT(DAY FROM CURRENT_DATE) = EXTRACT(DAY FROM recurring_task.created_at);
    END CASE;
    
    -- Create the task instance if needed and doesn't already exist
    IF should_create AND NOT EXISTS (
      SELECT 1 FROM daily_tasks 
      WHERE original_task_id = recurring_task.id 
      AND task_date = CURRENT_DATE
    ) THEN
      INSERT INTO daily_tasks (
        title, description, priority, task_type, 
        recurrence_pattern, task_date, original_task_id
      ) VALUES (
        recurring_task.title, recurring_task.description, recurring_task.priority, 'recurring',
        recurring_task.recurrence_pattern, CURRENT_DATE, recurring_task.id
      );
    END IF;
  END LOOP;
END;
$$ LANGUAGE plpgsql;
