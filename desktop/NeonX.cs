using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.IO;
using System.Windows.Forms;

namespace NeonX {
    static class Palette {
        public static Color C(string hex) { return ColorTranslator.FromHtml(hex); }
        public static readonly Color Bg=C("#0c1119"), Panel=C("#151d28"), Line=C("#273747"),
            Text=C("#edf3f5"), Muted=C("#95a5b6"), Lime=C("#baff48"), Cyan=C("#54e6d0"),
            Pink=C("#ff719e"), Purple=C("#b79aff"), Gold=C("#ffc66e");
        public static void Emblem(Graphics g, RectangleF r) {
            GraphicsState s=g.Save(); g.TranslateTransform(r.X,r.Y); g.ScaleTransform(r.Width/128,r.Height/128);
            using (var b=new SolidBrush(C("#182b30"))) g.FillEllipse(b,2,2,124,124);
            using (var p=new Pen(Lime,3)) g.DrawPolygon(p,new PointF[]{new PointF(18,39),new PointF(64,13),new PointF(110,39),new PointF(110,89),new PointF(64,115),new PointF(18,89)});
            PointF[] n={new PointF(32,82),new PointF(53,37),new PointF(67,37),new PointF(79,61),new PointF(91,34),new PointF(105,34),new PointF(83,84),new PointF(70,84),new PointF(57,58),new PointF(47,82)};
            using(var b=new LinearGradientBrush(new Rectangle(30,30,78,58),C("#e3ff9a"),Lime,45)) g.FillPolygon(b,n);
            g.Restore(s);
        }
    }
    class Entity {
        public float X,Y,TX,TY,Timer;
        public string Kind;
        public Entity(float x,float y,string kind) { X=x;Y=y;Kind=kind; }
    }
    class Game {
        public float X,Y,VX,VY,Elapsed,Invulnerable,DashCooldown,DashTime,DX,DY,Magnet;
        public int Score,Health,Cores,Powerups;
        public bool Shield,Finished;
        public int Mode,Level;
        public readonly List<Entity> Bots=new List<Entity>(), CoresList=new List<Entity>(), Items=new List<Entity>();
        readonly Random random=new Random();
        float shieldTimer,magnetTimer;
        public float Duration { get { return Mode==0?90:Mode==1?60:45; } }
        public void Reset(int mode,int level) {
            Mode=mode;Level=level;X=260;Y=260;VX=VY=Elapsed=Invulnerable=DashCooldown=DashTime=Magnet=0;
            Score=Cores=Powerups=0;Health=3;Shield=Finished=false;shieldTimer=magnetTimer=0;
            Bots.Clear();CoresList.Clear();Items.Clear();
            int count=mode==0?3:mode==1?4:1;
            for(int i=0;i<count;i++) Bots.Add(new Entity(590+(i%2)*125,100+i*85,"bot"));
            for(int i=0;i<6;i++) SpawnCore();
            Items.Add(new Entity(365,355,"shield"));Items.Add(new Entity(480,180,"magnet"));
        }
        float Dist(float x,float y,float xx,float yy) { float a=x-xx,b=y-yy;return (float)Math.Sqrt(a*a+b*b); }
        float Clamp(float n,float min,float max) { return Math.Max(min,Math.Min(max,n)); }
        void SpawnCore() {
            float x=0,y=0;
            for(int i=0;i<30;i++) {
                x=55+(float)random.NextDouble()*790;y=50+(float)random.NextDouble()*380;
                bool ok=Dist(x,y,X,Y)>65;
                foreach(Entity c in CoresList) if(Dist(x,y,c.X,c.Y)<65) ok=false;
                if(ok) break;
            }
            CoresList.Add(new Entity(x,y,"core"));
        }
        public bool Dash(float x,float y) {
            if(Finished || DashCooldown>0) return false;
            if(x==0 && y==0) { x=VX;y=VY; } if(x==0 && y==0) x=1;
            float d=Dist(0,0,x,y);DX=x/d;DY=y/d;DashTime=.22f;DashCooldown=4.5f;return true;
        }
        public void Step(float dt,float ix,float iy) {
            if(Finished) return;
            dt=Clamp(dt,0,.05f);Elapsed+=dt;Invulnerable=Math.Max(0,Invulnerable-dt);
            DashCooldown=Math.Max(0,DashCooldown-dt);Magnet=Math.Max(0,Magnet-dt);
            float len=Dist(0,0,ix,iy);if(len==0) len=1;
            VX=ix/len*205;VY=iy/len*205;
            if(DashTime>0) { VX=DX*620;VY=DY*620;DashTime=Math.Max(0,DashTime-dt); }
            X=Clamp(X+VX*dt,19,881);Y=Clamp(Y+VY*dt,19,461);
            for(int i=Items.Count-1;i>=0;i--) {
                Entity p=Items[i];if(Dist(X,Y,p.X,p.Y)<30) {
                    if(p.Kind=="shield") { Shield=true;shieldTimer=12; }
                    else { Magnet=7;magnetTimer=12; }
                    Powerups++;Items.RemoveAt(i);
                }
            }
            if(shieldTimer>0) { shieldTimer-=dt;if(shieldTimer<=0) Items.Add(new Entity(60+(float)random.NextDouble()*780,55+(float)random.NextDouble()*370,"shield")); }
            if(magnetTimer>0) { magnetTimer-=dt;if(magnetTimer<=0) Items.Add(new Entity(60+(float)random.NextDouble()*780,55+(float)random.NextDouble()*370,"magnet")); }
            for(int i=CoresList.Count-1;i>=0;i--) {
                Entity c=CoresList[i];float d=Dist(X,Y,c.X,c.Y);
                if(Magnet>0 && d>0 && d<170) { float move=Math.Min(d,300*dt);c.X+=(X-c.X)/d*move;c.Y+=(Y-c.Y)/d*move; }
                if(Dist(X,Y,c.X,c.Y)<27) { CoresList.RemoveAt(i);Cores++;Score+=100;SpawnCore(); }
            }
            foreach(Entity b in Bots) {
                b.Timer-=dt;
                if(b.Timer<=0) {
                    b.Timer=Level==0?.8f:Level==1?.42f:.22f;
                    float d=Dist(X,Y,b.X,b.Y);
                    if(Mode==2 && d>220) { b.TX=450+(float)Math.Cos(Elapsed/2)*260;b.TY=240+(float)Math.Sin(Elapsed/2)*150; }
                    else { float predict=(d<200 || Mode==1)?(Level==0?0:Level==1?.48f:.85f):0;
                        b.TX=Clamp(X+VX*predict,20,880);b.TY=Clamp(Y+VY*predict,20,460); }
                }
                float dist=Dist(b.X,b.Y,b.TX,b.TY);
                if(dist>0) { float speed=(Level==0?65:Level==1?96:125)*(1+Math.Min(Elapsed/180,.3f));
                    float move=Math.Min(dist,speed*dt);b.X+=(b.TX-b.X)/dist*move;b.Y+=(b.TY-b.Y)/dist*move; }
                if(Dist(X,Y,b.X,b.Y)<32 && Invulnerable<=0) {
                    if(Shield) { Shield=false;Invulnerable=1; } else { Health--;Invulnerable=2; }
                }
            }
            if(Mode==1) Score=Cores*100+(int)(Elapsed*10);
            Finished=Health<=0 || Elapsed>=Duration;
        }
    }
    class ArcadeCanvas : Control {
        public Game Game;
        public bool Preview=true;
        public ArcadeCanvas(Game game) { Game=game;DoubleBuffered=true;BackColor=Palette.Bg;SetStyle(ControlStyles.ResizeRedraw,true); }
        void Line(Graphics g,Color c,float x,float y,float xx,float yy,float width) {
            using(var p=new Pen(c,width)) g.DrawLine(p,x,y,xx,yy);
        }
        void Circle(Graphics g,Color c,float x,float y,float r,bool fill) {
            if(fill) using(var b=new SolidBrush(c)) g.FillEllipse(b,x-r,y-r,r*2,r*2);
            else using(var p=new Pen(c,1.5f)) g.DrawEllipse(p,x-r,y-r,r*2,r*2);
        }
        void LabelAt(Graphics g,string text,float x,float y,Color color) {
            using(var f=new Font("Segoe UI",9,FontStyle.Bold)) using(var b=new SolidBrush(color)) g.DrawString(text,f,b,x,y);
        }
        void Ship(Graphics g,float x,float y,float angle,Color c) {
            Circle(g,Color.FromArgb(130,c),x,y,29,false);
            GraphicsState s=g.Save();g.TranslateTransform(x,y);g.RotateTransform(angle);
            PointF[] hull={new PointF(-23,-14),new PointF(2,-20),new PointF(25,-4),new PointF(3,13),new PointF(-22,8)};
            using(var b=new SolidBrush(Color.FromArgb(110,c))) g.FillPolygon(b,hull);
            using(var p=new Pen(c,2)) g.DrawPolygon(p,hull);
            using(var b=new SolidBrush(c)) g.FillPolygon(b,new PointF[]{new PointF(-17,-12),new PointF(1,-17),new PointF(18,-5),new PointF(-4,-5)});
            using(var b=new SolidBrush(Palette.Bg)) g.FillPolygon(b,new PointF[]{new PointF(-6,-11),new PointF(3,-13),new PointF(12,-6),new PointF(3,-2)});
            Line(g,c,-18,-11,-10,-13,2);Line(g,c,-18,5,-10,7,2);g.Restore(s);
        }
        void Gem(Graphics g,float x,float y,Color c) {
            Circle(g,Color.FromArgb(50,c),x,y,20,true);
            PointF[] p={new PointF(x,y-14),new PointF(x+10,y-2),new PointF(x,y+12),new PointF(x-10,y-2)};
            using(var b=new SolidBrush(c)) g.FillPolygon(b,p);
            using(var pen=new Pen(Color.White,1)) g.DrawPolygon(pen,p);
            Line(g,Color.White,x-8,y-2,x+8,y-2,1);
        }
        protected override void OnPaint(PaintEventArgs e) {
            Graphics g=e.Graphics;g.SmoothingMode=SmoothingMode.AntiAlias;
            float scale=Math.Min((float)ClientSize.Width/900,(float)ClientSize.Height/480);
            if(scale<=0) return;
            GraphicsState saved=g.Save();g.TranslateTransform((ClientSize.Width-900*scale)/2,(ClientSize.Height-480*scale)/2);g.ScaleTransform(scale,scale);
            using(var b=new LinearGradientBrush(new Rectangle(0,0,900,480),Palette.C("#143139"),Palette.C("#102027"),35)) g.FillRectangle(b,0,0,900,480);
            for(int x=0;x<=900;x+=30) Line(g,Palette.C("#294746"),x,0,x,480,1);
            for(int y=0;y<=480;y+=30) Line(g,Palette.C("#294746"),0,y,900,y,1);
            for(int x=30;x<900;x+=60) for(int y=30;y<480;y+=60) Circle(g,Palette.C("#537267"),x,y,1.5f,true);
            using(var p=new Pen(Palette.C("#527e70"),3)) g.DrawRectangle(p,3,3,894,474);
            using(var p=new Pen(Palette.C("#3e615b"),1)) { p.DashStyle=DashStyle.Dash;g.DrawRectangle(p,20,20,860,440);g.DrawEllipse(p,382,172,136,136); }
            for(int x=100;x<850;x+=120) { Line(g,Palette.Cyan,x,7,x+30,7,2);Line(g,Palette.Cyan,x,473,x+30,473,2); }
            if(Preview) {
                using(var p=new Pen(Color.FromArgb(140,Palette.Pink),2)) { p.DashStyle=DashStyle.Dash;g.DrawLine(p,330,245,570,160);g.DrawLine(p,330,265,675,305); }
                foreach(PointF p in new PointF[]{new PointF(160,150),new PointF(405,116),new PointF(470,265),new PointF(775,120),new PointF(200,373),new PointF(795,403)}) Gem(g,p.X,p.Y,Palette.Cyan);
                Ship(g,290,255,0,Palette.Lime);Ship(g,600,150,160,Palette.Pink);Ship(g,710,310,190,Palette.Pink);Ship(g,510,365,205,Palette.Pink);
                LabelAt(g,"PLAYER 01",250,208,Palette.Lime);LabelAt(g,"AI RIVAL",570,101,Palette.Pink);
            } else {
                foreach(Entity c in Game.CoresList) Gem(g,c.X,c.Y,Palette.Cyan);
                foreach(Entity b in Game.Bots) Ship(g,b.X,b.Y,(float)(Math.Atan2(Game.Y-b.Y,Game.X-b.X)*180/Math.PI),Palette.Pink);
                if(Game.Invulnerable<=0 || ((int)(Game.Elapsed*12))%2==0)
                    Ship(g,Game.X,Game.Y,(float)(Math.Atan2(Game.VY,Game.VX==0?1:Game.VX)*180/Math.PI),Palette.Lime);
                if(Game.Shield) Circle(g,Palette.Gold,Game.X,Game.Y,36,false);
                if(Game.Magnet>0) Circle(g,Palette.Purple,Game.X,Game.Y,170,false);
            }
            foreach(Entity p in Game.Items) {
                Color c=p.Kind=="shield"?Palette.Gold:Palette.Purple;
                Circle(g,Color.FromArgb(75,c),p.X,p.Y,17,true);Circle(g,c,p.X,p.Y,15,false);
                LabelAt(g,p.Kind=="shield"?"S":"M",p.X-7,p.Y-10,c);
            }
            LabelAt(g,"GRID 01  /  ACTIVE FIELD",27,430,Palette.Muted);g.Restore(saved);
        }
    }
    class ArcadeForm : Form {
        readonly Game game=new Game();
        readonly HashSet<Keys> keys=new HashSet<Keys>();
        readonly Stopwatch clock=new Stopwatch();
        readonly Timer timer=new Timer();
        readonly Label score=new Label(),health=new Label(),time=new Label(),power=new Label(),stats=new Label(),status=new Label();
        readonly Button start=new Button(),dash=new Button();
        readonly Button[] modes={new Button(),new Button(),new Button()};
        readonly ComboBox difficulty=new ComboBox();
        readonly ArcadeCanvas canvas;
        int mode,level=1,state, games,best,totalCores;
        double previous;
        // 0 preview, 1 playing, 2 paused, 3 finished
        string RecordPath { get { return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"NeonX","records.txt"); } }
        public ArcadeForm() {
            Text="NeonX";BackColor=Palette.Bg;ForeColor=Palette.Text;Font=new Font("Segoe UI",10);
            MinimumSize=new Size(900,620);Size=new Size(1160,740);StartPosition=FormStartPosition.CenterScreen;
            KeyPreview=true;DoubleBuffered=true;
            try { Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch {}
            LoadRecords();game.Reset(mode,level);
            var root=new TableLayoutPanel { Dock=DockStyle.Fill,Padding=new Padding(22),ColumnCount=1,RowCount=4,BackColor=Palette.Bg };
            root.RowStyles.Add(new RowStyle(SizeType.Absolute,76));
            root.RowStyles.Add(new RowStyle(SizeType.Absolute,68));
            root.RowStyles.Add(new RowStyle(SizeType.Percent,100));
            root.RowStyles.Add(new RowStyle(SizeType.Absolute,31));
            Controls.Add(root);
            var header=new Panel { Dock=DockStyle.Fill,BackColor=Palette.Bg };
            header.Paint+=delegate(object sender,PaintEventArgs e) {
                e.Graphics.SmoothingMode=SmoothingMode.AntiAlias;Palette.Emblem(e.Graphics,new RectangleF(0,4,58,58));
            };
            var title=LabelAt("NeonX",23,Palette.Text,FontStyle.Bold);title.Location=new Point(72,0);title.Size=new Size(240,40);header.Controls.Add(title);
            var sub=LabelAt("AI ARCADE  /  DESKTOP",9,Palette.Lime,FontStyle.Bold);sub.Location=new Point(74,42);sub.Size=new Size(250,19);header.Controls.Add(sub);
            status=ReplaceLabel(status,"PREVIEW",10,Palette.Cyan);
            status.Dock=DockStyle.Right;status.Width=115;status.TextAlign=ContentAlignment.MiddleRight;header.Controls.Add(status);
            root.Controls.Add(header,0,0);
            var hud=new TableLayoutPanel { Dock=DockStyle.Fill,ColumnCount=4,RowCount=1,BackColor=Palette.Panel,Padding=new Padding(10,3,10,3),Margin=new Padding(0,0,0,8) };
            Label[] vals={score,health,time,power};string[] captions={"SCORE","HEALTH","TIME","POWER-UPS"};
            for(int i=0;i<4;i++) {
                hud.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,25));
                var cell=new Panel { Dock=DockStyle.Fill,Padding=new Padding(10,1,0,0) };
                var cap=LabelAt(captions[i],8,Palette.Muted,FontStyle.Bold);cap.Location=new Point(10,2);cap.Size=new Size(120,17);cell.Controls.Add(cap);
                vals[i].Font=new Font("Segoe UI",15,FontStyle.Bold);vals[i].ForeColor=i==1?Palette.Pink:i==3?Palette.Purple:Palette.Lime;
                vals[i].Location=new Point(9,20);vals[i].Size=new Size(200,29);cell.Controls.Add(vals[i]);hud.Controls.Add(cell,i,0);
            }
            root.Controls.Add(hud,0,1);
            var content=new TableLayoutPanel { Dock=DockStyle.Fill,ColumnCount=2,RowCount=1,BackColor=Palette.Bg,Margin=Padding.Empty };
            content.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,100));content.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute,224));
            canvas=new ArcadeCanvas(game) { Dock=DockStyle.Fill,Margin=new Padding(0,0,12,0) };content.Controls.Add(canvas,0,0);
            var side=new Panel { Dock=DockStyle.Fill,BackColor=Palette.Panel,Padding=new Padding(12),Margin=Padding.Empty };
            var stack=new FlowLayoutPanel { Dock=DockStyle.Fill,FlowDirection=FlowDirection.TopDown,WrapContents=false,AutoScroll=true,BackColor=Palette.Panel };
            side.Controls.Add(stack);content.Controls.Add(side,1,0);root.Controls.Add(content,0,2);
            AddCaption(stack,"GAME MODE");
            string[] names={"Core Rush","Survival","Time Trial"};
            for(int i=0;i<3;i++) {
                int n=i;StyleButton(modes[i],names[i],false);modes[i].Height=34;
                modes[i].Click+=delegate { if(state!=1) { mode=n;Preview(); } };
                stack.Controls.Add(modes[i]);
            }
            AddCaption(stack,"DIFFICULTY");
            difficulty.DropDownStyle=ComboBoxStyle.DropDownList;difficulty.BackColor=Palette.Bg;difficulty.ForeColor=Palette.Text;
            difficulty.Width=184;difficulty.Items.AddRange(new object[]{"Easy","Adaptive","Expert"});difficulty.SelectedIndex=1;
            difficulty.SelectedIndexChanged+=delegate { if(state!=1) { level=difficulty.SelectedIndex;Preview(); } };
            stack.Controls.Add(difficulty);
            AddCaption(stack,"MATCH CONTROLS");
            StyleButton(start,"Start game",true);start.Height=40;start.Click+=delegate { StartAction(); };stack.Controls.Add(start);
            StyleButton(dash,"Dash  ·  Shift",false);dash.Click+=delegate { ActivateDash(); };stack.Controls.Add(dash);
            var help=new Button();StyleButton(help,"How to play",false);help.Click+=delegate {
                if(state==1) Pause();
                MessageBox.Show(this,"Move with WASD or the arrow keys. Collect cyan cores and avoid pink rivals.\n\nPress Shift to dash. Gold shields absorb one hit. Purple magnets pull nearby cores for 7 seconds.\n\nSpace starts or pauses the game.","NeonX · How to play",MessageBoxButtons.OK,MessageBoxIcon.Information);
            };stack.Controls.Add(help);
            AddCaption(stack,"PLAYER RECORDS");stats.ForeColor=Palette.Muted;stats.Width=185;stats.Height=70;stack.Controls.Add(stats);
            var footer=LabelAt("WASD / ARROWS  Move     ·     SHIFT  Dash     ·     SPACE  Pause",10,Palette.Muted,FontStyle.Regular);
            footer.Dock=DockStyle.Fill;footer.TextAlign=ContentAlignment.BottomLeft;root.Controls.Add(footer,0,3);
            KeyDown+=OnDown;KeyUp+=delegate(object sender,KeyEventArgs e) { keys.Remove(e.KeyCode); };
            Deactivate+=delegate { keys.Clear();if(state==1) Pause(); };
            timer.Interval=16;timer.Tick+=TickGame;clock.Start();timer.Start();Preview();
        }
        Label ReplaceLabel(Label old,string text,float size,Color color) {
            old.Text=text;old.Font=new Font("Segoe UI",size,FontStyle.Bold);old.ForeColor=color;return old;
        }
        Label LabelAt(string text,float size,Color color,FontStyle style) {
            return new Label { Text=text,Font=new Font("Segoe UI",size,style),ForeColor=color,BackColor=Color.Transparent,AutoSize=false };
        }
        void AddCaption(FlowLayoutPanel p,string text) {
            var l=LabelAt(text,8,Palette.Muted,FontStyle.Bold);l.Width=185;l.Height=23;l.Margin=new Padding(3,9,3,0);p.Controls.Add(l);
        }
        void StyleButton(Button b,string text,bool primary) {
            b.Text=text;b.Width=184;b.Height=32;b.FlatStyle=FlatStyle.Flat;b.FlatAppearance.BorderColor=primary?Palette.Lime:Palette.Line;
            b.BackColor=primary?Palette.Lime:Palette.Bg;b.ForeColor=primary?Palette.Bg:Palette.Text;
            b.Font=new Font("Segoe UI",10,FontStyle.Bold);b.Cursor=Cursors.Hand;b.TabStop=false;
            b.Margin=new Padding(3,3,3,3);
        }
        void Preview() {
            state=0;keys.Clear();game.Reset(mode,level);canvas.Preview=true;start.Text="Start game";status.Text="PREVIEW";UpdateUI();
        }
        void StartAction() {
            if(state==1) { Pause();return; }
            if(state!=2) game.Reset(mode,level);
            state=1;canvas.Preview=false;start.Text="Pause";status.Text="LIVE";keys.Clear();previous=clock.Elapsed.TotalSeconds;UpdateUI();
        }
        void Pause() { state=2;start.Text="Resume";status.Text="PAUSED";keys.Clear();UpdateUI(); }
        void Direction(out float x,out float y) {
            x=(keys.Contains(Keys.D)||keys.Contains(Keys.Right)?1:0)-(keys.Contains(Keys.A)||keys.Contains(Keys.Left)?1:0);
            y=(keys.Contains(Keys.S)||keys.Contains(Keys.Down)?1:0)-(keys.Contains(Keys.W)||keys.Contains(Keys.Up)?1:0);
        }
        void ActivateDash() {
            if(state!=1) return;
            float x,y;Direction(out x,out y);game.Dash(x,y);UpdateUI();
        }
        void OnDown(object sender,KeyEventArgs e) {
            bool fresh=keys.Add(e.KeyCode);
            if(e.KeyCode==Keys.Space && fresh) { StartAction();e.SuppressKeyPress=true; }
            else if(e.KeyCode==Keys.ShiftKey && fresh) { ActivateDash();e.SuppressKeyPress=true; }
            else if(e.KeyCode==Keys.Left || e.KeyCode==Keys.Right || e.KeyCode==Keys.Up || e.KeyCode==Keys.Down) e.SuppressKeyPress=true;
        }
        void TickGame(object sender,EventArgs e) {
            double now=clock.Elapsed.TotalSeconds;float dt=(float)Math.Min(.05,now-previous);previous=now;
            if(state==1) {
                float x,y;Direction(out x,out y);game.Step(dt,x,y);
                if(game.Finished) {
                    state=3;start.Text="Play again";status.Text=game.Health>0?"COMPLETE":"RUN ENDED";keys.Clear();
                    games++;best=Math.Max(best,game.Score);totalCores+=game.Cores;SaveRecords();
                }
            }
            if(state==1 || state==3) { UpdateUI();canvas.Invalidate(); }
        }
        void UpdateUI() {
            score.Text=game.Score.ToString("N0");health.Text=new string('●',game.Health)+new string('○',3-game.Health);
            time.Text=((int)Math.Ceiling(Math.Max(0,game.Duration-game.Elapsed))).ToString()+"s";
            power.Text=(game.Shield?"Shield ":"")+(game.Magnet>0?"Magnet "+Math.Ceiling(game.Magnet)+"s":"");
            if(power.Text.Length==0) power.Text="None";
            dash.Enabled=state==1 && game.DashCooldown<=0;
            dash.Text=game.DashCooldown>0?"Dash  ·  "+Math.Ceiling(game.DashCooldown)+"s":"Dash  ·  Shift";
            for(int i=0;i<3;i++) {
                modes[i].BackColor=i==mode?Palette.C("#293b2c"):Palette.Bg;
                modes[i].ForeColor=i==mode?Palette.Lime:Palette.Text;
                modes[i].Enabled=state!=1;
            }
            difficulty.Enabled=state!=1;
            stats.Text="Best score   "+best.ToString("N0")+"\nGames played   "+games+"\nCores collected   "+totalCores;
        }
        void LoadRecords() {
            try {
                if(!File.Exists(RecordPath)) return;
                string[] a=File.ReadAllText(RecordPath).Split('|');
                if(a.Length==3) { int.TryParse(a[0],out games);int.TryParse(a[1],out best);int.TryParse(a[2],out totalCores); }
            } catch {}
        }
        void SaveRecords() {
            try { Directory.CreateDirectory(Path.GetDirectoryName(RecordPath));File.WriteAllText(RecordPath,games+"|"+best+"|"+totalCores); } catch {}
        }
    }
    static class Program {
        [STAThread] static void Main() {
            Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new ArcadeForm());
        }
    }
}
