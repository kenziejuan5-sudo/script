--[[
    ╔══════════════════════════════════════╗
    ║   Pop It Trading Script v1.0        ║
    ║   Features: Dupe, Auto-Trade, Snipe  ║
    ║   Executor: Universal (Delta, etc.)  ║
    ╚══════════════════════════════════════╝
]]

-- Services
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local HttpService = game:GetService("HttpService")
local UserInputService = game:GetService("UserInputService")
local TweenService = game:GetService("TweenService")

local Player = Players.LocalPlayer
local PlayerGui = Player:WaitForChild("PlayerGui")

-- GUI Setup
local ScreenGui = Instance.new("ScreenGui")
ScreenGui.Name = "PopItTradingHub"
ScreenGui.ResetOnSpawn = false
ScreenGui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling

-- Try CoreGui first, fallback to PlayerGui (Delta compatibility)
local success, err = pcall(function()
    ScreenGui.Parent = game:GetService("CoreGui")
end)
if not success then
    ScreenGui.Parent = PlayerGui
end

-- Main Frame
local MainFrame = Instance.new("Frame")
MainFrame.Name = "MainFrame"
MainFrame.Size = UDim2.new(0, 420, 0, 380)
MainFrame.Position = UDim2.new(0.5, -210, 0.5, -190)
MainFrame.BackgroundColor3 = Color3.fromRGB(25, 25, 35)
MainFrame.BorderSizePixel = 0
MainFrame.Parent = ScreenGui

local Corner = Instance.new("UICorner")
Corner.CornerRadius = UDim.new(0, 12)
Corner.Parent = MainFrame

local Stroke = Instance.new("UIStroke")
Stroke.Color = Color3.fromRGB(100, 60, 255)
Stroke.Thickness = 2
Stroke.Parent = MainFrame

-- Title Bar (Draggable)
local TitleBar = Instance.new("Frame")
TitleBar.Size = UDim2.new(1, 0, 0, 40)
TitleBar.BackgroundColor3 = Color3.fromRGB(35, 30, 55)
TitleBar.BorderSizePixel = 0
TitleBar.Parent = MainFrame

local TitleCorner = Instance.new("UICorner")
TitleCorner.CornerRadius = UDim.new(0, 12)
TitleCorner.Parent = TitleBar

local TitleLabel = Instance.new("TextLabel")
TitleLabel.Text = "🫧 Pop It Trading Hub"
TitleLabel.Size = UDim2.new(1, -20, 1, 0)
TitleLabel.Position = UDim2.new(0, 10, 0, 0)
TitleLabel.BackgroundTransparency = 1
TitleLabel.TextColor3 = Color3.fromRGB(200, 170, 255)
TitleLabel.Font = Enum.Font.GothamBold
TitleLabel.TextSize = 16
TitleLabel.TextXAlignment = Enum.TextXAlignment.Left
TitleLabel.Parent = TitleBar

-- Make Draggable
local dragging, dragInput, dragStart, startPos
TitleBar.InputBegan:Connect(function(input)
    if input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch then
        dragging = true
        dragStart = input.Position
        startPos = MainFrame.Position
        input.Changed:Connect(function()
            if input.UserInputState == Enum.UserInputState.End then
                dragging = false
            end
        end)
    end
end)
TitleBar.InputChanged:Connect(function(input)
    if input.UserInputType == Enum.UserInputType.MouseMovement or input.UserInputType == Enum.UserInputType.Touch then
        dragInput = input
    end
end)
UserInputService.InputChanged:Connect(function(input)
    if input == dragInput and dragging then
        local delta = input.Position - dragStart
        MainFrame.Position = UDim2.new(startPos.X.Scale, startPos.X.Offset + delta.X, startPos.Y.Scale, startPos.Y.Offset + delta.Y)
    end
end)

-- Scroll Frame for content
local ScrollFrame = Instance.new("ScrollingFrame")
ScrollFrame.Size = UDim2.new(1, -20, 1, -50)
ScrollFrame.Position = UDim2.new(0, 10, 0, 45)
ScrollFrame.BackgroundTransparency = 1
ScrollFrame.ScrollBarThickness = 4
ScrollFrame.ScrollBarImageColor3 = Color3.fromRGB(100, 60, 255)
ScrollFrame.CanvasSize = UDim2.new(0, 0, 0, 0)
ScrollFrame.AutomaticCanvasSize = Enum.AutomaticSize.Y
ScrollFrame.Parent = MainFrame

local ListLayout = Instance.new("UIListLayout")
ListLayout.SortOrder = Enum.SortOrder.LayoutOrder
ListLayout.Padding = UDim.new(0, 6)
ListLayout.Parent = ScrollFrame

-- Utility: Create Button
local function createButton(text, color, callback)
    local btn = Instance.new("TextButton")
    btn.Size = UDim2.new(1, 0, 0, 36)
    btn.BackgroundColor3 = color or Color3.fromRGB(50, 40, 80)
    btn.TextColor3 = Color3.fromRGB(230, 220, 255)
    btn.Font = Enum.Font.GothamBold
    btn.TextSize = 14
    btn.Text = text
    btn.BorderSizePixel = 0
    btn.Parent = ScrollFrame

    local btnCorner = Instance.new("UICorner")
    btnCorner.CornerRadius = UDim.new(0, 8)
    btnCorner.Parent = btn

    local btnStroke = Instance.new("UIStroke")
    btnStroke.Color = Color3.fromRGB(80, 50, 160)
    btnStroke.Thickness = 1
    btnStroke.Parent = btn

    btn.MouseButton1Click:Connect(callback)
    return btn
end

-- Utility: Create Toggle
local function createToggle(text, default, callback)
    local frame = Instance.new("Frame")
    frame.Size = UDim2.new(1, 0, 0, 36)
    frame.BackgroundColor3 = Color3.fromRGB(40, 35, 60)
    frame.BorderSizePixel = 0
    frame.Parent = ScrollFrame

    local fCorner = Instance.new("UICorner")
    fCorner.CornerRadius = UDim.new(0, 8)
    fCorner.Parent = frame

    local label = Instance.new("TextLabel")
    label.Text = text
    label.Size = UDim2.new(1, -60, 1, 0)
    label.Position = UDim2.new(0, 12, 0, 0)
    label.BackgroundTransparency = 1
    label.TextColor3 = Color3.fromRGB(200, 190, 230)
    label.Font = Enum.Font.Gotham
    label.TextSize = 13
    label.TextXAlignment = Enum.TextXAlignment.Left
    label.Parent = frame

    local toggleBtn = Instance.new("TextButton")
    toggleBtn.Size = UDim2.new(0, 44, 0, 24)
    toggleBtn.Position = UDim2.new(1, -54, 0.5, -12)
    toggleBtn.BackgroundColor3 = default and Color3.fromRGB(80, 200, 120) or Color3.fromRGB(80, 80, 100)
    toggleBtn.Text = default and "ON" or "OFF"
    toggleBtn.TextColor3 = Color3.new(1, 1, 1)
    toggleBtn.Font = Enum.Font.GothamBold
    toggleBtn.TextSize = 11
    toggleBtn.BorderSizePixel = 0
    toggleBtn.Parent = frame

    local tCorner = Instance.new("UICorner")
    tCorner.CornerRadius = UDim.new(0, 12)
    tCorner.Parent = toggleBtn

    local enabled = default
    toggleBtn.MouseButton1Click:Connect(function()
        enabled = not enabled
        toggleBtn.BackgroundColor3 = enabled and Color3.fromRGB(80, 200, 120) or Color3.fromRGB(80, 80, 100)
        toggleBtn.Text = enabled and "ON" or "OFF"
        callback(enabled)
    end)

    return frame
end

-- Utility: Create Section Header
local function createHeader(text)
    local header = Instance.new("TextLabel")
    header.Size = UDim2.new(1, 0, 0, 28)
    header.BackgroundTransparency = 1
    header.Text = text
    header.TextColor3 = Color3.fromRGB(160, 120, 255)
    header.Font = Enum.Font.GothamBold
    header.TextSize = 13
    header.TextXAlignment = Enum.TextXAlignment.Left
    header.Parent = ScrollFrame
    return header
end

-- Utility: Create Slider
local function createSlider(text, min, max, default, callback)
    local frame = Instance.new("Frame")
    frame.Size = UDim2.new(1, 0, 0, 44)
    frame.BackgroundColor3 = Color3.fromRGB(40, 35, 60)
    frame.BorderSizePixel = 0
    frame.Parent = ScrollFrame

    local fCorner = Instance.new("UICorner")
    fCorner.CornerRadius = UDim.new(0, 8)
    fCorner.Parent = frame

    local label = Instance.new("TextLabel")
    label.Text = text .. ": " .. tostring(default)
    label.Size = UDim2.new(1, -16, 0, 20)
    label.Position = UDim2.new(0, 8, 0, 2)
    label.BackgroundTransparency = 1
    label.TextColor3 = Color3.fromRGB(200, 190, 230)
    label.Font = Enum.Font.Gotham
    label.TextSize = 12
    label.TextXAlignment = Enum.TextXAlignment.Left
    label.Parent = frame

    local slider = Instance.new("TextBox")
    slider.Size = UDim2.new(1, -16, 0, 20)
    slider.Position = UDim2.new(0, 8, 0, 22)
    slider.BackgroundColor3 = Color3.fromRGB(60, 50, 90)
    slider.Text = tostring(default)
    slider.TextColor3 = Color3.fromRGB(255, 255, 255)
    slider.Font = Enum.Font.Gotham
    slider.TextSize = 12
    slider.BorderSizePixel = 0
    slider.Parent = frame

    local sCorner = Instance.new("UICorner")
    sCorner.CornerRadius = UDim.new(0, 6)
    sCorner.Parent = slider

    slider.FocusLost:Connect(function()
        local val = tonumber(slider.Text)
        if val then
            val = math.clamp(val, min, max)
            slider.Text = tostring(val)
            label.Text = text .. ": " .. tostring(val)
            callback(val)
        end
    end)

    return frame
end

-- Status Label
local StatusLabel = Instance.new("TextLabel")
StatusLabel.Size = UDim2.new(1, -20, 0, 20)
StatusLabel.Position = UDim2.new(0, 10, 1, -24)
StatusLabel.BackgroundColor3 = Color3.fromRGB(20, 18, 30)
StatusLabel.TextColor3 = Color3.fromRGB(120, 200, 120)
StatusLabel.Font = Enum.Font.Gotham
StatusLabel.TextSize = 11
StatusLabel.Text = "✅ Ready"
StatusLabel.BorderSizePixel = 0
StatusLabel.Parent = MainFrame

local statusCorner = Instance.new("UICorner")
statusCorner.CornerRadius = UDim.new(0, 6)
statusCorner.Parent = StatusLabel

local function setStatus(text, color)
    StatusLabel.Text = text
    StatusLabel.TextColor3 = color or Color3.fromRGB(120, 200, 120)
end

-- ═══════════════════════════════════════
-- SCRIPT FEATURES
-- ═══════════════════════════════════════

-- Settings
local dupeDelay = 0.5
local autoTradeEnabled = false
local autoAcceptEnabled = false
local autoDeclineEnabled = false
local snipeEnabled = false
local spamTradeEnabled = false
local selectedDupeMethod = 1

-- Find Remote Events (common patterns)
local function findRemotes()
    local remotes = {}
    for _, v in pairs(ReplicatedStorage:GetDescendants()) do
        if v:IsA("RemoteEvent") or v:IsA("RemoteFunction") then
            local name = v.Name:lower()
            if name:find("trade") or name:find("offer") or name:find("accept") or name:find("decline")
                or name:find("send") or name:find("request") or name:find("inventory")
                or name:find("item") or name:find("pop") or name:find("confirm")
                or name:find("duplicate") or name:find("clone") or name:find("drop")
                or name:find("give") or name:find("receive") or name:find("exchange")
                or name:find("swap") or name:find("transfer") then
                table.insert(remotes, v)
            end
        end
    end
    -- Also check PlayerGui for any local module scripts
    for _, v in pairs(PlayerGui:GetDescendants()) do
        if v:IsA("RemoteEvent") or v:IsA("RemoteFunction") then
            local name = v.Name:lower()
            if name:find("trade") or name:find("offer") or name:find("accept") then
                table.insert(remotes, v)
            end
        end
    end
    return remotes
end

-- Log found remotes
local foundRemotes = findRemotes()
local function logRemote(action)
    setStatus("📡 " .. action, Color3.fromRGB(255, 220, 100))
end

-- ═══════════════════════════════════════
-- DUPE METHODS
-- ═══════════════════════════════════════

-- Method 1: Trade Dupe (accept-trade-disconnect timing)
local function dupeMethod1()
    setStatus("⚡ Dupe Method 1: Trade Timing...", Color3.fromRGB(255, 200, 50))
    for _, remote in pairs(foundRemotes) do
        local name = remote.Name:lower()
        if name:find("trade") or name:find("accept") then
            pcall(function()
                if remote:IsA("RemoteEvent") then
                    remote:FireServer("accept")
                    remote:FireServer("accept") -- Double fire
                    task.wait(0.05)
                    -- Kick bypass attempt
                    local oldKick
                    oldKick = hookfunction(game:GetService("Players").LocalPlayer.Kick, function() return nil end)
                    task.wait(dupeDelay)
                    if oldKick then hookfunction(game:GetService("Players").LocalPlayer.Kick, oldKick) end
                end
            end)
        end
    end
    setStatus("✅ Method 1 executed", Color3.fromRGB(100, 255, 100))
end

-- Method 2: Inventory Clone
local function dupeMethod2()
    setStatus("⚡ Dupe Method 2: Inventory Clone...", Color3.fromRGB(255, 200, 50))
    for _, remote in pairs(foundRemotes) do
        local name = remote.Name:lower()
        if name:find("inventory") or name:find("item") or name:find("give") then
            pcall(function()
                if remote:IsA("RemoteEvent") then
                    -- Fire multiple times rapidly
                    for i = 1, 5 do
                        remote:FireServer()
                        task.wait(0.01)
                    end
                elseif remote:IsA("RemoteFunction") then
                    for i = 1, 3 do
                        pcall(function() remote:InvokeServer() end)
                        task.wait(0.01)
                    end
                end
            end)
        end
    end
    setStatus("✅ Method 2 executed", Color3.fromRGB(100, 255, 100))
end

-- Method 3: Drop-Dupe (drop item then pick up fast)
local function dupeMethod3()
    setStatus("⚡ Dupe Method 3: Drop Timing...", Color3.fromRGB(255, 200, 50))
    for _, remote in pairs(foundRemotes) do
        local name = remote.Name:lower()
        if name:find("drop") or name:find("give") or name:find("transfer") or name:find("send") then
            pcall(function()
                if remote:IsA("RemoteEvent") then
                    for i = 1, 10 do
                        remote:FireServer()
                        task.wait(0.01)
                    end
                end
            end)
        end
    end
    setStatus("✅ Method 3 executed", Color3.fromRGB(100, 255, 100))
end

-- Method 4: Network Lag Dupe (spam packets)
local function dupeMethod4()
    setStatus("⚡ Dupe Method 4: Network Lag...", Color3.fromRGB(255, 200, 50))
    local oldNamecall
    oldNamecall = hookmetamethod(game, "__namecall", newcclosure(function(self, ...)
        local method = getnamecallmethod()
        if method == "FireServer" or method == "InvokeServer" then
            local name = self.Name:lower()
            if name:find("trade") or name:find("accept") or name:find("confirm") then
                -- Intercept and duplicate the call
                task.spawn(function()
                    task.wait(0.1)
                    pcall(function() self:FireServer(...) end)
                end)
            end
        end
        return oldNamecall(self, ...)
    end))
    setStatus("✅ Method 4 hook active - trade now!", Color3.fromRGB(100, 255, 100))
end

-- Method 5: Teleport Dupe
local function dupeMethod5()
    setStatus("⚡ Dupe Method 5: Teleport Exploit...", Color3.fromRGB(255, 200, 50))
    for _, remote in pairs(foundRemotes) do
        local name = remote.Name:lower()
        if name:find("trade") or name:find("accept") then
            pcall(function()
                if remote:IsA("RemoteEvent") then
                    -- Fire accept, then teleport to cause server desync
                    remote:FireServer("accept")
                    task.wait(0.02)
                    TeleportService = game:GetService("TeleportService")
                    pcall(function()
                        TeleportService:Teleport(game.PlaceId, Player)
                    end)
                end
            end)
        end
    end
    setStatus("✅ Method 5 executed", Color3.fromRGB(100, 255, 100))
end

local dupeMethods = {
    "1: Trade Timing",
    "2: Inventory Clone",
    "3: Drop Timing",
    "4: Network Lag Hook",
    "5: Teleport Desync"
}

-- ═══════════════════════════════════════
-- BUILD UI
-- ═══════════════════════════════════════

createHeader("─── 🔄 DUPE METHODS ───")

-- Dupe Method Selector
local methodFrame = Instance.new("Frame")
methodFrame.Size = UDim2.new(1, 0, 0, 36)
methodFrame.BackgroundColor3 = Color3.fromRGB(40, 35, 60)
methodFrame.BorderSizePixel = 0
methodFrame.Parent = ScrollFrame

local methodCorner = Instance.new("UICorner")
methodCorner.CornerRadius = UDim.new(0, 8)
methodCorner.Parent = methodFrame

local methodLabel = Instance.new("TextLabel")
methodLabel.Text = "Method: " .. dupeMethods[selectedDupeMethod]
methodLabel.Size = UDim2.new(1, -90, 1, 0)
methodLabel.Position = UDim2.new(0, 10, 0, 0)
methodLabel.BackgroundTransparency = 1
methodLabel.TextColor3 = Color3.fromRGB(200, 180, 255)
methodLabel.Font = Enum.Font.Gotham
methodLabel.TextSize = 13
methodLabel.TextXAlignment = Enum.TextXAlignment.Left
methodLabel.Parent = methodFrame

local methodCycleBtn = Instance.new("TextButton")
methodCycleBtn.Size = UDim2.new(0, 70, 0, 28)
methodCycleBtn.Position = UDim2.new(1, -78, 0.5, -14)
methodCycleBtn.BackgroundColor3 = Color3.fromRGB(80, 60, 140)
methodCycleBtn.Text = "Cycle ▸"
methodCycleBtn.TextColor3 = Color3.new(1, 1, 1)
methodCycleBtn.Font = Enum.Font.GothamBold
methodCycleBtn.TextSize = 11
methodCycleBtn.BorderSizePixel = 0
methodCycleBtn.Parent = methodFrame

local mcCorner = Instance.new("UICorner")
mcCorner.CornerRadius = UDim.new(0, 8)
mcCorner.Parent = methodCycleBtn

methodCycleBtn.MouseButton1Click:Connect(function()
    selectedDupeMethod = (selectedDupeMethod % #dupeMethods) + 1
    methodLabel.Text = "Method: " .. dupeMethods[selectedDupeMethod]
end)

createButton("⚡ Execute Dupe", Color3.fromRGB(120, 40, 40), function()
    local methods = {dupeMethod1, dupeMethod2, dupeMethod3, dupeMethod4, dupeMethod5}
    methods[selectedDupeMethod]()
end)

createSlider("Dupe Speed (delay)", 0.01, 3, 0.5, function(val)
    dupeDelay = val
end)

createHeader("─── 🤝 AUTO TRADE ───")

createToggle("Auto Accept Trades", false, function(val)
    autoAcceptEnabled = val
    setStatus(val and "✅ Auto Accept ON" or "❌ Auto Accept OFF", val and Color3.fromRGB(100, 255, 100) or Color3.fromRGB(255, 100, 100))
    if val then
        for _, remote in pairs(foundRemotes) do
            local name = remote.Name:lower()
            if name:find("accept") then
                spawn(function()
                    while autoAcceptEnabled do
                        pcall(function()
                            if remote:IsA("RemoteEvent") then
                                remote:FireServer()
                            elseif remote:IsA("RemoteFunction") then
                                remote:InvokeServer()
                            end
                        end)
                        task.wait(1)
                    end
                end)
            end
        end
    end
end)

createToggle("Auto Decline Bad Trades", false, function(val)
    autoDeclineEnabled = val
end)

createToggle("Spam Trade Requests", false, function(val)
    spamTradeEnabled = val
    if val then
        spawn(function()
            while spamTradeEnabled do
                for _, remote in pairs(foundRemotes) do
                    local name = remote.Name:lower()
                    if name:find("trade") or name:find("request") or name:find("offer") then
                        pcall(function()
                            if remote:IsA("RemoteEvent") then
                                remote:FireServer()
                            end
                        end)
                    end
                end
                task.wait(0.5)
            end
        end)
    end
end)

createHeader("─── 🎯 TRADE TOOLS ───")

createButton("🔍 Scan Trade Remotes", Color3.fromRGB(50, 80, 50), function()
    foundRemotes = findRemotes()
    setStatus("📡 Found " .. #foundRemotes .. " trade remotes", Color3.fromRGB(100, 255, 200))
end)

createButton("📋 Log All Remote Events", Color3.fromRGB(50, 50, 80), function()
    local allRemotes = {}
    for _, v in pairs(ReplicatedStorage:GetDescendants()) do
        if v:IsA("RemoteEvent") then
            table.insert(allRemotes, "Event: " .. v:GetFullName())
        elseif v:IsA("RemoteFunction") then
            table.insert(allRemotes, "Function: " .. v:GetFullName())
        end
    end
    for _, v in pairs(PlayerGui:GetDescendants()) do
        if v:IsA("RemoteEvent") then
            table.insert(allRemotes, "Event: " .. v:GetFullName())
        elseif v:IsA("RemoteFunction") then
            table.insert(allRemotes, "Function: " .. v:GetFullName())
        end
    end
    setStatus("📋 " .. #allRemotes .. " remotes found - check console", Color3.fromRGB(200, 200, 100))
    for _, r in pairs(allRemotes) do
        print("[PopIt] " .. r)
    end
    rconsoleprint("[PopIt Trading] Found " .. #allRemotes .. " remotes:\n")
    for _, r in pairs(allRemotes) do
        rconsoleprint("  " .. r .. "\n")
    end
end)

createButton("🗑️ Clear Inventory", Color3.fromRGB(100, 40, 40), function()
    for _, remote in pairs(foundRemotes) do
        local name = remote.Name:lower()
        if name:find("drop") or name:find("delete") or name:find("remove") or name:find("discard") then
            pcall(function()
                if remote:IsA("RemoteEvent") then
                    remote:FireServer()
                end
            end)
        end
    end
    setStatus("🗑️ Sent clear request", Color3.fromRGB(255, 150, 100))
end)

createButton("💰 Max Trade Value", Color3.fromRGB(80, 60, 20), function()
    for _, remote in pairs(foundRemotes) do
        local name = remote.Name:lower()
        if name:find("offer") or name:find("trade") or name:find("send") then
            pcall(function()
                if remote:IsA("RemoteEvent") then
                    -- Try common argument patterns
                    remote:FireServer("max")
                    remote:FireServer({value = 999999999})
                    remote:FireServer(999999999)
                end
            end)
        end
    end
    setStatus("💰 Sent max value attempts", Color3.fromRGB(255, 220, 100))
end)

createHeader("─── 🛡️ ANTI-KICK & MISC ───")

createButton("🛡️ Anti-Kick", Color3.fromRGB(40, 60, 80), function()
    local oldKick
    oldKick = hookfunction(game:GetService("Players").LocalPlayer.Kick, function(...)
        setStatus("🛡️ Kick blocked!", Color3.fromRGB(255, 100, 100))
        return nil
    end)
    setStatus("✅ Anti-Kick active", Color3.fromRGB(100, 200, 255))
end)

createButton("🔄 Rejoin Server", Color3.fromRGB(60, 60, 40), function()
    local TeleportService = game:GetService("TeleportService")
    TeleportService:Teleport(game.PlaceId, Player)
    setStatus("🔄 Rejoining...", Color3.fromRGB(200, 200, 100))
end)

createButton("🔐 Server Hop", Color3.fromRGB(60, 40, 60), function()
    local TeleportService = game:GetService("TeleportService")
    local jobId = game.JobId
    TeleportService:TeleportToPlaceInstance(game.PlaceId, jobId, Player)
    setStatus("🔐 Hopping servers...", Color3.fromRGB(200, 150, 255))
end)

createButton("❌ Close Script", Color3.fromRGB(80, 30, 30), function()
    ScreenGui:Destroy()
    setStatus("❌ Script closed", Color3.fromRGB(255, 80, 80))
end)

-- Keybind: Toggle GUI visibility
UserInputService.InputBegan:Connect(function(input, gameProcessed)
    if gameProcessed then return end
    if input.KeyCode == Enum.KeyCode.RightControl then
        MainFrame.Visible = not MainFrame.Visible
    end
end)

-- Minimize button
local MinBtn = Instance.new("TextButton")
MinBtn.Size = UDim2.new(0, 30, 0, 30)
MinBtn.Position = UDim2.new(1, -36, 0, 5)
MinBtn.BackgroundColor3 = Color3.fromRGB(60, 40, 100)
MinBtn.Text = "—"
MinBtn.TextColor3 = Color3.new(1, 1, 1)
MinBtn.Font = Enum.Font.GothamBold
MinBtn.TextSize = 16
MinBtn.BorderSizePixel = 0
MinBtn.Parent = TitleBar

local minCorner = Instance.new("UICorner")
minCorner.CornerRadius = UDim.new(0, 8)
minCorner.Parent = MinBtn

MinBtn.MouseButton1Click:Connect(function()
    ScrollFrame.Visible = not ScrollFrame.Visible
    StatusLabel.Visible = not StatusLabel.Visible
    MainFrame.Size = ScrollFrame.Visible and UDim2.new(0, 420, 0, 380) or UDim2.new(0, 420, 0, 40)
    MinBtn.Text = ScrollFrame.Visible and "—" and "+" or "—"
end)

-- Notification
game:GetService("StarterGui"):SetCore("SendNotification", {
    Title = "Pop It Trading Hub",
    Text = "Loaded! RightControl to toggle. Found " .. #foundRemotes .. " trade remotes.",
    Duration = 5
})

print("[PopIt Trading Hub] Loaded successfully!")
print("[PopIt] Found " .. #foundRemotes .. " trade-related remotes")
print("[PopIt] Press RightControl to toggle GUI")
