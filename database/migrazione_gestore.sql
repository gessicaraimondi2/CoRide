-- Da eseguire UNA volta su un database già creato con la versione precedente dello schema
USE coride;
ALTER TABLE users ADD COLUMN sospeso TINYINT(1) NOT NULL DEFAULT 0 AFTER citta;
ALTER TABLE trips MODIFY stato ENUM('attivo','annullato','concluso','rimosso') NOT NULL DEFAULT 'attivo';
