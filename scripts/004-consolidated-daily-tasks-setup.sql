-- Consolidated script to set up daily tasks with scheduling features
-- Run this if you haven't run the previous scripts or need to reset

-- Drop existing daily_tasks table if it exists (be careful with this in production!)
-- DROP TABLE IF EXISTS daily_tasks;

-- Create daily_tasks table with all scheduling features
CREATE TABLE IF NOT EXISTS daily_tasks (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  completed BOOLEAN DEFAULT FALSE,
  priority TEXT CHECK (priority IN ('low', 'medium', 'high')) DEFAULT 'medium',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  task_date DATE DEFAULT CURRENT_DATE,
  task_type TEXT CHECK (task_type IN ('one-time', 'recurring', 'scheduled')) DEFAULT 'one-time',
  recurrence_pattern TEXT CHECK (recurrence_pattern IN ('daily', 'weekdays', 'weekends', 'weekly', 'monthly')) DEFAULT NULL,
  scheduled_date DATE DEFAULT NULL,
  is_template BOOLEAN DEFAULT FALSE,
  original_task_id UUID DEFAULT NULL
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_daily_tasks_task_date ON daily_tasks(task_date);
CREATE INDEX IF NOT EXISTS idx_daily_tasks_completed ON daily_tasks(completed);
CREATE INDEX IF NOT EXISTS idx_daily_tasks_priority ON daily_tasks(priority);
CREATE INDEX IF NOT EXISTS idx_daily_tasks_task_type ON daily_tasks(task_type);
CREATE INDEX IF NOT EXISTS idx_daily_tasks_scheduled_date ON daily_tasks(scheduled_date);
CREATE INDEX IF NOT EXISTS idx_daily_tasks_is_template ON daily_tasks(is_template);

-- Create updated_at trigger function if it doesn't exist
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for updated_at
DROP TRIGGER IF EXISTS update_daily_tasks_updated_at ON daily_tasks;
CREATE TRIGGER update_daily_tasks_updated_at
  BEFORE UPDATE ON daily_tasks
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Function to clean up and reset daily tasks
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

-- Test the setup by creating a sample task (optional)
-- INSERT INTO daily_tasks (title, description, priority, task_type) 
-- VALUES ('Welcome to Daily Tasks!', 'This is a sample task to test the setup.', 'medium', 'one-time');
