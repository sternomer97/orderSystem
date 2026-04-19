-- ============================================================
-- Printing Company Reservation System - Database Schema
-- SQL Server LocalDB
-- ============================================================

IF NOT EXISTS (SELECT * FROM sys.databases WHERE name = 'PrintingReservationSystem')
BEGIN
    CREATE DATABASE PrintingReservationSystem;
END
GO

USE PrintingReservationSystem;
GO

-- ============================================================
-- USERS TABLE
-- ============================================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Users')
BEGIN
    CREATE TABLE Users (
        Id           INT IDENTITY(1,1) PRIMARY KEY,
        Username     NVARCHAR(50)  NOT NULL UNIQUE,
        Email        NVARCHAR(100) NOT NULL UNIQUE,
        PasswordHash NVARCHAR(255) NOT NULL,
        Role         NVARCHAR(20)  NOT NULL CHECK (Role IN ('customer', 'warehouse_manager')),
        IsActive     BIT           NOT NULL DEFAULT 1,
        CreatedAt    DATETIME2     NOT NULL DEFAULT GETDATE()
    );
END
GO

-- ============================================================
-- PRODUCTS TABLE
-- ============================================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Products')
BEGIN
    CREATE TABLE Products (
        Id          INT IDENTITY(1,1) PRIMARY KEY,
        Name        NVARCHAR(100)   NOT NULL,
        Description NVARCHAR(500),
        Stock       INT             NOT NULL DEFAULT 0,
        Price       DECIMAL(10, 2)  NOT NULL,
        IsActive    BIT             NOT NULL DEFAULT 1,
        CreatedAt   DATETIME2       NOT NULL DEFAULT GETDATE(),
        UpdatedAt   DATETIME2       NOT NULL DEFAULT GETDATE()
    );
END
GO

-- ============================================================
-- ORDERS TABLE
-- ============================================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'Orders')
BEGIN
    CREATE TABLE Orders (
        Id          INT IDENTITY(1,1) PRIMARY KEY,
        CustomerId  INT             NOT NULL REFERENCES Users(Id),
        Status      NVARCHAR(20)    NOT NULL DEFAULT 'pending'
                        CHECK (Status IN ('pending', 'confirmed', 'cancelled')),
        Notes       NVARCHAR(500),
        TotalAmount DECIMAL(10, 2)  NOT NULL DEFAULT 0,
        CreatedAt   DATETIME2       NOT NULL DEFAULT GETDATE(),
        UpdatedAt   DATETIME2       NOT NULL DEFAULT GETDATE()
    );
END
GO

-- ============================================================
-- ORDER ITEMS TABLE
-- ============================================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'OrderItems')
BEGIN
    CREATE TABLE OrderItems (
        Id        INT IDENTITY(1,1) PRIMARY KEY,
        OrderId   INT            NOT NULL REFERENCES Orders(Id),
        ProductId INT            NOT NULL REFERENCES Products(Id),
        Quantity  INT            NOT NULL CHECK (Quantity > 0),
        UnitPrice DECIMAL(10,2)  NOT NULL,
        Subtotal  DECIMAL(10,2)  NOT NULL
    );
END
GO

-- ============================================================
-- SYSTEM LOGS TABLE
-- ============================================================
IF NOT EXISTS (SELECT * FROM sys.tables WHERE name = 'SystemLogs')
BEGIN
    CREATE TABLE SystemLogs (
        Id        INT IDENTITY(1,1) PRIMARY KEY,
        UserId    INT           REFERENCES Users(Id),
        Username  NVARCHAR(50),
        Role      NVARCHAR(20),
        Action    NVARCHAR(100) NOT NULL,
        Details   NVARCHAR(1000),
        IpAddress NVARCHAR(45),
        CreatedAt DATETIME2     NOT NULL DEFAULT GETDATE()
    );
END
GO

-- ============================================================
-- SAMPLE DATA
-- ============================================================
IF NOT EXISTS (SELECT TOP 1 * FROM Products)
BEGIN
    INSERT INTO Products (Name, Description, Stock, Price) VALUES
    (N'כרטיסי ביקור',  N'500 כרטיסי ביקור סטנדרטיים',      100, 49.99),
    (N'עלונים A4',     N'עלוני צבע מלא A4',                 200, 29.99),
    (N'חוברות A5',     N'חוברות מקופלות A5',                150, 39.99),
    (N'פוסטרים A3',    N'פוסטרים איכות גבוהה A3',           75,  59.99),
    (N'נייר מכתבים',   N'100 דפי נייר מכתבים מקצועיים',    120, 34.99);
END
GO
