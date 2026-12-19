ALTER TABLE grant_occurrences ADD COLUMN disbursed_on TEXT;
CREATE INDEX grant_status_events_grant ON grant_status_events(grant_id,created_at);
CREATE TRIGGER preserve_reported_records BEFORE UPDATE ON workspaces
BEGIN
 SELECT CASE WHEN EXISTS(
  SELECT 1 FROM json_each(OLD.data,'$.grants') old
  WHERE json_extract(old.value,'$.status')<>'planned'
  AND NOT EXISTS(SELECT 1 FROM json_each(NEW.data,'$.grants') n WHERE json_extract(n.value,'$.id')=json_extract(old.value,'$.id'))
 ) THEN RAISE(ABORT,'Reported records must be preserved') END;
END;
CREATE TRIGGER project_workspace_insert AFTER INSERT ON workspaces
BEGIN
  INSERT OR IGNORE INTO charities(ein,name,city,state,cause,revenue,assets,tax_period,source,retrieved)
    SELECT ein,name,city,state,cause,revenue,assets,tax_period,source,retrieved
    FROM directory_charities WHERE ein IN (
      SELECT json_extract(value,'$.ein') FROM json_each(NEW.data,'$.rules')
      UNION SELECT json_extract(value,'$.ein') FROM json_each(NEW.data,'$.grants')
      UNION SELECT value FROM json_each(NEW.data,'$.saved')
    );
  INSERT INTO daf_accounts(id,user_id,sponsor,nickname)
    VALUES(NEW.user_id||':primary',NEW.user_id,json_extract(NEW.data,'$.sponsor'),json_extract(NEW.data,'$.nickname'))
    ON CONFLICT(id) DO UPDATE SET sponsor=excluded.sponsor,nickname=excluded.nickname;
  INSERT OR IGNORE INTO balance_snapshots(id,account_id,cents,as_of,created_at)
    VALUES(NEW.user_id||':'||json_extract(NEW.data,'$.asOf')||':'||json_extract(NEW.data,'$.balance'),
    NEW.user_id||':primary',json_extract(NEW.data,'$.balance'),json_extract(NEW.data,'$.asOf'),NEW.updated_at);
  INSERT INTO grant_plans(id,user_id,goal,reserve,status)
    VALUES(NEW.user_id||':primary',NEW.user_id,json_extract(NEW.data,'$.goal'),json_extract(NEW.data,'$.reserve'),'active')
    ON CONFLICT(id) DO UPDATE SET goal=excluded.goal,reserve=excluded.reserve;
  INSERT INTO recurrence_rules(id,plan_id,ein,cents,start_date,end_date,frequency)
    SELECT NEW.user_id||':'||json_extract(value,'$.id'),NEW.user_id||':primary',
      json_extract(value,'$.ein'),json_extract(value,'$.cents'),json_extract(value,'$.start'),
      json_extract(value,'$.end'),json_extract(value,'$.frequency')
    FROM json_each(NEW.data,'$.rules') WHERE true
    ON CONFLICT(id) DO UPDATE SET ein=excluded.ein,cents=excluded.cents,start_date=excluded.start_date,
      end_date=excluded.end_date,frequency=excluded.frequency;
  INSERT OR IGNORE INTO recurrence_rules(id,plan_id,ein,cents,start_date,end_date,frequency)
    SELECT NEW.user_id||':legacy:'||json_extract(value,'$.id'),NEW.user_id||':primary',
      json_extract(value,'$.ein'),json_extract(value,'$.cents'),json_extract(value,'$.date'),
      json_extract(value,'$.date'),json_extract(value,'$.frequency')
    FROM json_each(NEW.data,'$.grants') AS g
    WHERE NOT EXISTS(SELECT 1 FROM recurrence_rules r WHERE r.id=NEW.user_id||':'||json_extract(g.value,'$.ruleId'));
  DELETE FROM grant_occurrences WHERE plan_id=NEW.user_id||':primary' AND status='planned'
    AND id NOT IN (SELECT NEW.user_id||':'||json_extract(value,'$.id') FROM json_each(NEW.data,'$.grants'));
  INSERT INTO grant_status_events(id,grant_id,status,created_at)
    SELECT lower(hex(randomblob(16))),old.id,json_extract(g.value,'$.status'),NEW.updated_at
    FROM json_each(NEW.data,'$.grants') g JOIN grant_occurrences old
      ON old.id=NEW.user_id||':'||json_extract(g.value,'$.id')
    WHERE old.status<>json_extract(g.value,'$.status');
  INSERT INTO grant_occurrences(id,plan_id,rule_id,ein,cents,scheduled_date,status,notes,disbursed_on)
    SELECT NEW.user_id||':'||json_extract(g.value,'$.id'),NEW.user_id||':primary',
      COALESCE((SELECT r.id FROM recurrence_rules r WHERE r.id=NEW.user_id||':'||json_extract(g.value,'$.ruleId')),
        NEW.user_id||':legacy:'||json_extract(g.value,'$.id')),
      json_extract(g.value,'$.ein'),json_extract(g.value,'$.cents'),json_extract(g.value,'$.date'),
      json_extract(g.value,'$.status'),json_extract(g.value,'$.notes'),json_extract(g.value,'$.disbursedOn')
    FROM json_each(NEW.data,'$.grants') g WHERE true
    ON CONFLICT(id) DO UPDATE SET rule_id=excluded.rule_id,ein=excluded.ein,cents=excluded.cents,
      scheduled_date=excluded.scheduled_date,status=excluded.status,notes=excluded.notes,disbursed_on=excluded.disbursed_on;
  INSERT INTO grant_status_events(id,grant_id,status,created_at)
    SELECT lower(hex(randomblob(16))),o.id,o.status,NEW.updated_at FROM grant_occurrences o
    WHERE o.plan_id=NEW.user_id||':primary' AND NOT EXISTS(SELECT 1 FROM grant_status_events e WHERE e.grant_id=o.id);
  DELETE FROM grant_occurrences WHERE plan_id=NEW.user_id||':primary' AND id NOT IN
    (SELECT NEW.user_id||':'||json_extract(value,'$.id') FROM json_each(NEW.data,'$.grants'));
  DELETE FROM saved_charities WHERE user_id=NEW.user_id;
  INSERT OR IGNORE INTO saved_charities(user_id,ein)
    SELECT NEW.user_id,value FROM json_each(NEW.data,'$.saved')
    WHERE EXISTS(SELECT 1 FROM charities WHERE ein=value);
  INSERT INTO audit_events(id,user_id,action,created_at)
    VALUES(lower(hex(randomblob(16))),NEW.user_id,'workspace.sync',NEW.updated_at);
END;
CREATE TRIGGER project_workspace_update AFTER UPDATE ON workspaces
BEGIN
  INSERT OR IGNORE INTO charities(ein,name,city,state,cause,revenue,assets,tax_period,source,retrieved)
    SELECT ein,name,city,state,cause,revenue,assets,tax_period,source,retrieved
    FROM directory_charities WHERE ein IN (
      SELECT json_extract(value,'$.ein') FROM json_each(NEW.data,'$.rules')
      UNION SELECT json_extract(value,'$.ein') FROM json_each(NEW.data,'$.grants')
      UNION SELECT value FROM json_each(NEW.data,'$.saved')
    );
  INSERT INTO daf_accounts(id,user_id,sponsor,nickname)
    VALUES(NEW.user_id||':primary',NEW.user_id,json_extract(NEW.data,'$.sponsor'),json_extract(NEW.data,'$.nickname'))
    ON CONFLICT(id) DO UPDATE SET sponsor=excluded.sponsor,nickname=excluded.nickname;
  INSERT OR IGNORE INTO balance_snapshots(id,account_id,cents,as_of,created_at)
    VALUES(NEW.user_id||':'||json_extract(NEW.data,'$.asOf')||':'||json_extract(NEW.data,'$.balance'),
    NEW.user_id||':primary',json_extract(NEW.data,'$.balance'),json_extract(NEW.data,'$.asOf'),NEW.updated_at);
  INSERT INTO grant_plans(id,user_id,goal,reserve,status)
    VALUES(NEW.user_id||':primary',NEW.user_id,json_extract(NEW.data,'$.goal'),json_extract(NEW.data,'$.reserve'),'active')
    ON CONFLICT(id) DO UPDATE SET goal=excluded.goal,reserve=excluded.reserve;
  INSERT INTO recurrence_rules(id,plan_id,ein,cents,start_date,end_date,frequency)
    SELECT NEW.user_id||':'||json_extract(value,'$.id'),NEW.user_id||':primary',
      json_extract(value,'$.ein'),json_extract(value,'$.cents'),json_extract(value,'$.start'),
      json_extract(value,'$.end'),json_extract(value,'$.frequency')
    FROM json_each(NEW.data,'$.rules') WHERE true
    ON CONFLICT(id) DO UPDATE SET ein=excluded.ein,cents=excluded.cents,start_date=excluded.start_date,
      end_date=excluded.end_date,frequency=excluded.frequency;
  INSERT OR IGNORE INTO recurrence_rules(id,plan_id,ein,cents,start_date,end_date,frequency)
    SELECT NEW.user_id||':legacy:'||json_extract(value,'$.id'),NEW.user_id||':primary',
      json_extract(value,'$.ein'),json_extract(value,'$.cents'),json_extract(value,'$.date'),
      json_extract(value,'$.date'),json_extract(value,'$.frequency')
    FROM json_each(NEW.data,'$.grants') AS g
    WHERE NOT EXISTS(SELECT 1 FROM recurrence_rules r WHERE r.id=NEW.user_id||':'||json_extract(g.value,'$.ruleId'));
  DELETE FROM grant_occurrences WHERE plan_id=NEW.user_id||':primary' AND status='planned'
    AND id NOT IN (SELECT NEW.user_id||':'||json_extract(value,'$.id') FROM json_each(NEW.data,'$.grants'));
  INSERT INTO grant_status_events(id,grant_id,status,created_at)
    SELECT lower(hex(randomblob(16))),old.id,json_extract(g.value,'$.status'),NEW.updated_at
    FROM json_each(NEW.data,'$.grants') g JOIN grant_occurrences old
      ON old.id=NEW.user_id||':'||json_extract(g.value,'$.id')
    WHERE old.status<>json_extract(g.value,'$.status');
  INSERT INTO grant_occurrences(id,plan_id,rule_id,ein,cents,scheduled_date,status,notes,disbursed_on)
    SELECT NEW.user_id||':'||json_extract(g.value,'$.id'),NEW.user_id||':primary',
      COALESCE((SELECT r.id FROM recurrence_rules r WHERE r.id=NEW.user_id||':'||json_extract(g.value,'$.ruleId')),
        NEW.user_id||':legacy:'||json_extract(g.value,'$.id')),
      json_extract(g.value,'$.ein'),json_extract(g.value,'$.cents'),json_extract(g.value,'$.date'),
      json_extract(g.value,'$.status'),json_extract(g.value,'$.notes'),json_extract(g.value,'$.disbursedOn')
    FROM json_each(NEW.data,'$.grants') g WHERE true
    ON CONFLICT(id) DO UPDATE SET rule_id=excluded.rule_id,ein=excluded.ein,cents=excluded.cents,
      scheduled_date=excluded.scheduled_date,status=excluded.status,notes=excluded.notes,disbursed_on=excluded.disbursed_on;
  INSERT INTO grant_status_events(id,grant_id,status,created_at)
    SELECT lower(hex(randomblob(16))),o.id,o.status,NEW.updated_at FROM grant_occurrences o
    WHERE o.plan_id=NEW.user_id||':primary' AND NOT EXISTS(SELECT 1 FROM grant_status_events e WHERE e.grant_id=o.id);
  DELETE FROM grant_occurrences WHERE plan_id=NEW.user_id||':primary' AND id NOT IN
    (SELECT NEW.user_id||':'||json_extract(value,'$.id') FROM json_each(NEW.data,'$.grants'));
  DELETE FROM saved_charities WHERE user_id=NEW.user_id;
  INSERT OR IGNORE INTO saved_charities(user_id,ein)
    SELECT NEW.user_id,value FROM json_each(NEW.data,'$.saved')
    WHERE EXISTS(SELECT 1 FROM charities WHERE ein=value);
  INSERT INTO audit_events(id,user_id,action,created_at)
    VALUES(lower(hex(randomblob(16))),NEW.user_id,'workspace.sync',NEW.updated_at);
END;
