const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
canvas.width = 800;
canvas.height = 600;

const scoreElement = document.getElementById('score');
const livesElement = document.getElementById('lives');
const gameOverDiv = document.getElementById('gameOver');
const finalScoreElement = document.getElementById('finalScore');
const restartBtn = document.getElementById('restartBtn');

let gameState = {
    score: 0,
    lives: 3,
    isGameOver: false,
    keys: {},
    lastShootTime: 0,
    shootCooldown: 250
};

class Player {
    constructor() {
        this.width = 40;
        this.height = 50;
        this.x = canvas.width / 2 - this.width / 2;
        this.y = canvas.height - this.height - 20;
        this.speed = 5;
        this.color = '#00ffff';
    }

    draw() {
        ctx.save();
        ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
        
        ctx.fillStyle = this.color;
        ctx.shadowBlur = 15;
        ctx.shadowColor = this.color;
        
        ctx.beginPath();
        ctx.moveTo(0, -this.height / 2);
        ctx.lineTo(-this.width / 2, this.height / 2);
        ctx.lineTo(0, this.height / 3);
        ctx.lineTo(this.width / 2, this.height / 2);
        ctx.closePath();
        ctx.fill();
        
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-5, -10, 10, 15);
        
        ctx.fillStyle = '#ff6600';
        ctx.shadowColor = '#ff6600';
        ctx.beginPath();
        ctx.moveTo(-this.width / 3, this.height / 2);
        ctx.lineTo(-this.width / 3, this.height / 2 + 10);
        ctx.lineTo(-this.width / 4, this.height / 2 + 5);
        ctx.closePath();
        ctx.fill();
        
        ctx.beginPath();
        ctx.moveTo(this.width / 3, this.height / 2);
        ctx.lineTo(this.width / 3, this.height / 2 + 10);
        ctx.lineTo(this.width / 4, this.height / 2 + 5);
        ctx.closePath();
        ctx.fill();
        
        ctx.restore();
    }

    move() {
        if (gameState.keys['ArrowLeft'] && this.x > 0) {
            this.x -= this.speed;
        }
        if (gameState.keys['ArrowRight'] && this.x < canvas.width - this.width) {
            this.x += this.speed;
        }
        if (gameState.keys['ArrowUp'] && this.y > 0) {
            this.y -= this.speed;
        }
        if (gameState.keys['ArrowDown'] && this.y < canvas.height - this.height) {
            this.y += this.speed;
        }
    }
}

class Bullet {
    constructor(x, y, isPlayerBullet = true) {
        this.width = 4;
        this.height = 15;
        this.x = x;
        this.y = y;
        this.speed = isPlayerBullet ? -10 : 5;
        this.isPlayerBullet = isPlayerBullet;
        this.color = isPlayerBullet ? '#00ff00' : '#ff0000';
    }

    draw() {
        ctx.fillStyle = this.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = this.color;
        ctx.fillRect(this.x, this.y, this.width, this.height);
        ctx.shadowBlur = 0;
    }

    update() {
        this.y += this.speed;
    }

    isOffScreen() {
        return this.y < -this.height || this.y > canvas.height;
    }
}

class Enemy {
    constructor() {
        this.width = 35;
        this.height = 35;
        this.x = Math.random() * (canvas.width - this.width);
        this.y = -this.height;
        this.speed = 1 + Math.random() * 2;
        this.color = '#ff0066';
        this.lastShootTime = Date.now();
        this.shootCooldown = 2000 + Math.random() * 2000;
    }

    draw() {
        ctx.save();
        ctx.translate(this.x + this.width / 2, this.y + this.height / 2);
        
        ctx.fillStyle = this.color;
        ctx.shadowBlur = 15;
        ctx.shadowColor = this.color;
        
        ctx.beginPath();
        ctx.moveTo(0, this.height / 2);
        ctx.lineTo(-this.width / 2, -this.height / 2);
        ctx.lineTo(0, -this.height / 3);
        ctx.lineTo(this.width / 2, -this.height / 2);
        ctx.closePath();
        ctx.fill();
        
        ctx.fillStyle = '#660033';
        ctx.fillRect(-5, 0, 10, 10);
        
        ctx.restore();
    }

    update() {
        this.y += this.speed;
    }

    shouldShoot() {
        const now = Date.now();
        if (now - this.lastShootTime > this.shootCooldown) {
            this.lastShootTime = now;
            return true;
        }
        return false;
    }

    isOffScreen() {
        return this.y > canvas.height;
    }
}

class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.vx = (Math.random() - 0.5) * 5;
        this.vy = (Math.random() - 0.5) * 5;
        this.radius = Math.random() * 3 + 1;
        this.color = color;
        this.life = 1;
        this.decay = 0.02;
    }

    draw() {
        ctx.save();
        ctx.globalAlpha = this.life;
        ctx.fillStyle = this.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.life -= this.decay;
    }

    isDead() {
        return this.life <= 0;
    }
}

class Game {
    constructor() {
        this.player = new Player();
        this.bullets = [];
        this.enemies = [];
        this.particles = [];
        this.enemySpawnTimer = 0;
        this.enemySpawnInterval = 120;
    }

    spawnEnemy() {
        this.enemySpawnTimer++;
        if (this.enemySpawnTimer >= this.enemySpawnInterval) {
            this.enemies.push(new Enemy());
            this.enemySpawnTimer = 0;
            if (this.enemySpawnInterval > 40) {
                this.enemySpawnInterval -= 0.5;
            }
        }
    }

    createExplosion(x, y, color) {
        for (let i = 0; i < 20; i++) {
            this.particles.push(new Particle(x, y, color));
        }
    }

    checkCollisions() {
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            const bullet = this.bullets[i];
            
            if (bullet.isPlayerBullet) {
                for (let j = this.enemies.length - 1; j >= 0; j--) {
                    const enemy = this.enemies[j];
                    if (this.isColliding(bullet, enemy)) {
                        this.createExplosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, '#ff0066');
                        this.bullets.splice(i, 1);
                        this.enemies.splice(j, 1);
                        gameState.score += 10;
                        scoreElement.textContent = gameState.score;
                        break;
                    }
                }
            } else {
                if (this.isColliding(bullet, this.player)) {
                    this.createExplosion(this.player.x + this.player.width / 2, this.player.y + this.player.height / 2, '#00ffff');
                    this.bullets.splice(i, 1);
                    this.takeDamage();
                }
            }
        }

        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const enemy = this.enemies[i];
            if (this.isColliding(enemy, this.player)) {
                this.createExplosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2, '#ff0066');
                this.enemies.splice(i, 1);
                this.takeDamage();
            }
        }
    }

    isColliding(obj1, obj2) {
        return obj1.x < obj2.x + obj2.width &&
               obj1.x + obj1.width > obj2.x &&
               obj1.y < obj2.y + obj2.height &&
               obj1.y + obj1.height > obj2.y;
    }

    takeDamage() {
        gameState.lives--;
        livesElement.textContent = gameState.lives;
        if (gameState.lives <= 0) {
            this.gameOver();
        }
    }

    gameOver() {
        gameState.isGameOver = true;
        finalScoreElement.textContent = gameState.score;
        gameOverDiv.classList.remove('hidden');
    }

    update() {
        if (gameState.isGameOver) return;

        ctx.clearRect(0, 0, canvas.width, canvas.height);

        this.player.move();
        this.player.draw();

        if (gameState.keys[' ']) {
            const now = Date.now();
            if (now - gameState.lastShootTime > gameState.shootCooldown) {
                this.bullets.push(new Bullet(
                    this.player.x + this.player.width / 2 - 2,
                    this.player.y
                ));
                gameState.lastShootTime = now;
            }
        }

        for (let i = this.bullets.length - 1; i >= 0; i--) {
            this.bullets[i].update();
            this.bullets[i].draw();
            if (this.bullets[i].isOffScreen()) {
                this.bullets.splice(i, 1);
            }
        }

        this.spawnEnemy();

        for (let i = this.enemies.length - 1; i >= 0; i--) {
            this.enemies[i].update();
            this.enemies[i].draw();
            
            if (this.enemies[i].shouldShoot() && this.enemies[i].y > 50) {
                this.bullets.push(new Bullet(
                    this.enemies[i].x + this.enemies[i].width / 2 - 2,
                    this.enemies[i].y + this.enemies[i].height,
                    false
                ));
            }
            
            if (this.enemies[i].isOffScreen()) {
                this.enemies.splice(i, 1);
            }
        }

        for (let i = this.particles.length - 1; i >= 0; i--) {
            this.particles[i].update();
            this.particles[i].draw();
            if (this.particles[i].isDead()) {
                this.particles.splice(i, 1);
            }
        }

        this.checkCollisions();

        requestAnimationFrame(() => this.update());
    }
}

const game = new Game();

document.addEventListener('keydown', (e) => {
    gameState.keys[e.key] = true;
    if (e.key === ' ') {
        e.preventDefault();
    }
});

document.addEventListener('keyup', (e) => {
    gameState.keys[e.key] = false;
});

restartBtn.addEventListener('click', () => {
    gameState.score = 0;
    gameState.lives = 3;
    gameState.isGameOver = false;
    scoreElement.textContent = 0;
    livesElement.textContent = 3;
    gameOverDiv.classList.add('hidden');
    
    game.bullets = [];
    game.enemies = [];
    game.particles = [];
    game.enemySpawnTimer = 0;
    game.enemySpawnInterval = 120;
    game.player = new Player();
});

game.update();
