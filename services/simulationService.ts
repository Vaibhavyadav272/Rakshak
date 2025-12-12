
// RESQ-SIM: Multi-Agent Simulation Engine

export interface Agent {
    id: number;
    x: number;
    y: number;
    type: 'VICTIM' | 'RESPONDER' | 'POLICE';
    status: 'IDLE' | 'MOVING' | 'ON_SITE';
    vx: number;
    vy: number;
}

export const initializeAgents = (width: number, height: number): Agent[] => {
    const agents: Agent[] = [];
    
    // 1 Victim in center
    agents.push({
        id: 0,
        x: width / 2,
        y: height / 2,
        type: 'VICTIM',
        status: 'IDLE',
        vx: 0,
        vy: 0
    });

    // 10 Responders random
    for(let i=1; i<=10; i++) {
        agents.push({
            id: i,
            x: Math.random() * width,
            y: Math.random() * height,
            type: 'RESPONDER',
            status: 'IDLE',
            vx: (Math.random() - 0.5) * 2,
            vy: (Math.random() - 0.5) * 2
        });
    }

    // 2 Police
    for(let i=11; i<=12; i++) {
        agents.push({
            id: i,
            x: Math.random() * width,
            y: Math.random() * height,
            type: 'POLICE',
            status: 'IDLE',
            vx: (Math.random() - 0.5) * 4, // Faster
            vy: (Math.random() - 0.5) * 4
        });
    }

    return agents;
};

export const updateSimulation = (agents: Agent[], width: number, height: number, isEmergency: boolean): Agent[] => {
    const victim = agents[0];
    
    return agents.map(agent => {
        if (agent.type === 'VICTIM') return agent; // Static victim

        let { x, y, vx, vy } = agent;

        if (isEmergency) {
            // Swarm Logic: Move towards victim
            const dx = victim.x - x;
            const dy = victim.y - y;
            const dist = Math.sqrt(dx*dx + dy*dy);
            
            if (dist > 10) {
                const speed = agent.type === 'POLICE' ? 3 : 1.5;
                vx = (dx / dist) * speed;
                vy = (dy / dist) * speed;
                agent.status = 'MOVING';
            } else {
                vx = 0;
                vy = 0;
                agent.status = 'ON_SITE';
            }
        } else {
            // Idle wander
            if (Math.random() < 0.05) {
                vx = (Math.random() - 0.5) * 2;
                vy = (Math.random() - 0.5) * 2;
            }
            agent.status = 'IDLE';
        }

        x += vx;
        y += vy;

        // Boundaries
        if (x < 0) x = width;
        if (x > width) x = 0;
        if (y < 0) y = height;
        if (y > height) y = 0;

        return { ...agent, x, y, vx, vy };
    });
};
