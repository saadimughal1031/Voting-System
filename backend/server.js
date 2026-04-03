require('dotenv').config();
const express = require('express');
const path = require('path');
const cors = require('cors');
const { initDatabase, run, get, all } = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve frontend as static files
app.use(express.static(path.join(__dirname, '../frontend')));
// Serve root assets (for bg.jpg)
app.use('/assets', express.static(path.join(__dirname, '..')));

// Initialize database
initDatabase().then(() => {
  console.log('Database ready');
}).catch(err => {
  console.error('Database initialization failed:', err);
  process.exit(1);
});

// ==================== VOTER ENDPOINTS ====================

// Register voter
app.post('/api/voters/register', async (req, res) => {
  try {
    const { cnic, name, father_name, address, photo } = req.body;

    if (!cnic || !name || !father_name || !address) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    if (cnic.length !== 13 || !/^\d+$/.test(cnic)) {
      return res.status(400).json({ error: 'CNIC must be exactly 13 digits' });
    }

    // Check if CNIC already exists
    const existing = await get('SELECT id FROM voters WHERE cnic = ?', [cnic]);
    if (existing) {
      return res.status(409).json({ error: 'This CNIC is already registered' });
    }

    const result = await run(
      'INSERT INTO voters (cnic, name, father_name, address, photo) VALUES (?, ?, ?, ?, ?)',
      [cnic, name, father_name, address, photo || null]
    );

    res.status(201).json({ 
      message: 'Registration successful',
      voterId: result.id 
    });
  } catch (err) {
    console.error('Registration error:', err);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// Voter login
app.post('/api/voters/login', async (req, res) => {
  try {
    const { cnic } = req.body;

    if (!cnic) {
      return res.status(400).json({ error: 'CNIC is required' });
    }

    const voter = await get('SELECT * FROM voters WHERE cnic = ?', [cnic]);
    if (!voter) {
      return res.status(404).json({ error: 'CNIC not registered. Please register first.' });
    }

    res.json({ 
      message: 'Login successful',
      voter: {
        id: voter.id,
        cnic: voter.cnic,
        name: voter.name,
        father_name: voter.father_name,
        address: voter.address
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed' });
  }
});

// ==================== ELECTION ENDPOINTS ====================

// Get active elections
app.get('/api/elections/active', async (req, res) => {
  try {
    const elections = await all(
      'SELECT * FROM elections WHERE status = ? ORDER BY created_at DESC',
      ['running']
    );
    res.json(elections);
  } catch (err) {
    console.error('Error fetching active elections:', err);
    res.status(500).json({ error: 'Failed to fetch elections' });
  }
});

// Get all elections (for admin)
app.get('/api/elections', async (req, res) => {
  try {
    const elections = await all('SELECT * FROM elections ORDER BY created_at DESC');
    res.json(elections);
  } catch (err) {
    console.error('Error fetching elections:', err);
    res.status(500).json({ error: 'Failed to fetch elections' });
  }
});

// Get parties for an election
app.get('/api/elections/:id/parties', async (req, res) => {
  try {
    const { id } = req.params;
    const parties = await all(
      'SELECT * FROM parties WHERE election_id = ? ORDER BY name',
      [id]
    );
    res.json(parties);
  } catch (err) {
    console.error('Error fetching parties:', err);
    res.status(500).json({ error: 'Failed to fetch parties' });
  }
});

// Get candidates for a party
app.get('/api/parties/:id/candidates', async (req, res) => {
  try {
    const { id } = req.params;
    const candidates = await all(
      'SELECT * FROM candidates WHERE party_id = ? ORDER BY name',
      [id]
    );
    res.json(candidates);
  } catch (err) {
    console.error('Error fetching candidates:', err);
    res.status(500).json({ error: 'Failed to fetch candidates' });
  }
});

// ==================== VOTE ENDPOINTS ====================

// Cast vote
app.post('/api/votes/cast', async (req, res) => {
  try {
    const { cnic, electionId, partyId, candidateId } = req.body;

    if (!cnic || !electionId || !partyId || !candidateId) {
      return res.status(400).json({ error: 'All fields are required' });
    }

    // Check if voter is registered
    const voter = await get('SELECT id FROM voters WHERE cnic = ?', [cnic]);
    if (!voter) {
      return res.status(403).json({ error: 'CNIC not registered. Please register first.' });
    }

    // Check if election is running
    const election = await get('SELECT status FROM elections WHERE id = ?', [electionId]);
    if (!election) {
      return res.status(404).json({ error: 'Election not found' });
    }
    if (election.status !== 'running') {
      return res.status(403).json({ error: 'Election is not currently active' });
    }

    // Check if already voted
    const existingVote = await get(
      'SELECT id FROM votes WHERE election_id = ? AND cnic = ?',
      [electionId, cnic]
    );
    if (existingVote) {
      return res.status(409).json({ error: 'You have already voted in this election' });
    }

    // Verify candidate belongs to party and election
    const candidate = await get(
      'SELECT id FROM candidates WHERE id = ? AND party_id = ? AND election_id = ?',
      [candidateId, partyId, electionId]
    );
    if (!candidate) {
      return res.status(400).json({ error: 'Invalid candidate selection' });
    }

    await run(
      'INSERT INTO votes (election_id, cnic, party_id, candidate_id) VALUES (?, ?, ?, ?)',
      [electionId, cnic, partyId, candidateId]
    );

    res.status(201).json({ message: 'Vote cast successfully' });
  } catch (err) {
    console.error('Vote casting error:', err);
    if (err.message.includes('UNIQUE constraint failed')) {
      return res.status(409).json({ error: 'You have already voted in this election' });
    }
    res.status(500).json({ error: 'Failed to cast vote' });
  }
});

// ==================== RESULTS ENDPOINT ====================

// Get results for an election
app.get('/api/results/:electionId', async (req, res) => {
  try {
    const { electionId } = req.params;

    const election = await get('SELECT * FROM elections WHERE id = ?', [electionId]);
    if (!election) {
      return res.status(404).json({ error: 'Election not found' });
    }

    // Results only available if election results are published
    if (!election.is_published) {
      return res.status(403).json({ 
        error: 'Results are not available. Election results have not been published yet.',
        status: election.status
      });
    }

    // Get vote counts per candidate
    const results = await all(`
      SELECT 
        c.id as candidate_id,
        c.name as candidate_name,
        c.image as candidate_image,
        p.id as party_id,
        p.name as party_name,
        p.image as party_image,
        COUNT(v.id) as vote_count
      FROM candidates c
      LEFT JOIN votes v ON c.id = v.candidate_id
      LEFT JOIN parties p ON c.party_id = p.id
      WHERE c.election_id = ?
      GROUP BY c.id, c.name, c.image, p.id, p.name, p.image
      ORDER BY vote_count DESC, c.name
    `, [electionId]);

    // Find winner
    const winner = results.length > 0 && results[0].vote_count > 0 ? results[0] : null;
    const totalVotes = results.reduce((sum, r) => sum + r.vote_count, 0);

    res.json({
      election: {
        id: election.id,
        name: election.name,
        description: election.description
      },
      results,
      winner,
      totalVotes
    });
  } catch (err) {
    console.error('Error fetching results:', err);
    res.status(500).json({ error: 'Failed to fetch results' });
  }
});

// ==================== ADMIN ENDPOINTS ====================

// Admin login
app.post('/api/admin/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (username === process.env.ADMIN_USERNAME && password === process.env.ADMIN_PASSWORD) {
      res.json({ message: 'Login successful', admin: true });
    } else {
      res.status(401).json({ error: 'Invalid credentials' });
    }
  } catch (err) {
    console.error('Admin login error:', err);
    res.status(500).json({ error: 'Login failed' });
  }
});

// Create election (admin only - in production, add auth middleware)
app.post('/api/admin/elections', async (req, res) => {
  try {
    const { name, description } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Election name is required' });
    }

    const result = await run(
      'INSERT INTO elections (name, description) VALUES (?, ?)',
      [name, description || null]
    );

    res.status(201).json({ 
      message: 'Election created',
      electionId: result.id 
    });
  } catch (err) {
    console.error('Error creating election:', err);
    res.status(500).json({ error: 'Failed to create election' });
  }
});

// Create full election (unified endpoint)
app.post('/api/admin/elections/full', async (req, res) => {
  try {
    const { id, name, description, parties } = req.body;

    if (!id || !name) {
      return res.status(400).json({ error: 'Election ID and name are required' });
    }
    if (!parties || parties.length === 0) {
      return res.status(400).json({ error: 'At least one party is required' });
    }
    
    // Validate candidates across all parties
    let hasCandidates = false;
    for (const party of parties) {
      if (party.candidates && party.candidates.length > 0) {
        hasCandidates = true;
        break;
      }
    }
    if (!hasCandidates) {
      return res.status(400).json({ error: 'At least one candidate is required' });
    }

    try {
      // Create election with explicit ID
      await run('INSERT INTO elections (id, name, description) VALUES (?, ?, ?)', [id, name, description || null]);
      
      for (const party of parties) {
        const pRes = await run('INSERT INTO parties (election_id, name, image) VALUES (?, ?, ?)', [id, party.name, party.image || null]);
        
        if (party.candidates) {
          for (const cand of party.candidates) {
            await run('INSERT INTO candidates (election_id, party_id, name, image) VALUES (?, ?, ?, ?)', [id, pRes.id, cand.name, cand.image || null]);
          }
        }
      }
      res.status(201).json({ message: 'Full election created successfully', electionId: id });
    } catch (dbErr) {
      // Clean up on failure to emulate a transaction
      try {
        await run('DELETE FROM candidates WHERE election_id = ?', [id]);
        await run('DELETE FROM parties WHERE election_id = ?', [id]);
        await run('DELETE FROM elections WHERE id = ?', [id]);
      } catch (e) {}
      throw dbErr;
    }
  } catch (err) {
    if (err.message && err.message.includes('UNIQUE constraint failed: elections.id')) {
        return res.status(409).json({ error: 'Election with this ID already exists.' });
    }
    console.error('Error creating full election:', err);
    res.status(500).json({ error: 'Failed to create full election' });
  }
});

// Update full election (unified endpoint)
app.put('/api/admin/elections/full/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, parties } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Election name is required' });
    }
    if (!parties || parties.length === 0) {
      return res.status(400).json({ error: 'At least one party is required' });
    }
    
    // Validate candidates across all parties
    let hasCandidates = false;
    for (const party of parties) {
      if (party.candidates && party.candidates.length > 0) {
        hasCandidates = true;
        break;
      }
    }
    if (!hasCandidates) {
      return res.status(400).json({ error: 'At least one candidate is required' });
    }

    try {
      // Update basic details
      await run('UPDATE elections SET name = ?, description = ? WHERE id = ?', [name, description || null, id]);
      
      // Get existing parties to compute diff
      const existingParties = await all('SELECT id FROM parties WHERE election_id = ?', [id]);
      const partyIdsToKeep = parties.map(p => p.id).filter(pid => pid);

      // Delete parties not in the payload
      for (const ep of existingParties) {
        if (!partyIdsToKeep.includes(ep.id)) {
           await run('DELETE FROM parties WHERE id = ?', [ep.id]);
        }
      }

      for (const party of parties) {
        let partyId = party.id;
        if (!partyId || partyId > 1000000000) { 
          // new party (frontend uses timestamp > 1bn)
          const pRes = await run('INSERT INTO parties (election_id, name, image) VALUES (?, ?, ?)', [id, party.name, party.image || null]);
          partyId = pRes.id;
        } else {
          // existing party
          await run('UPDATE parties SET name = ?, image = ? WHERE id = ?', [party.name, party.image || null, partyId]);
          
          // diff candidates for existing party
          const existingCands = await all('SELECT id FROM candidates WHERE party_id = ?', [partyId]);
          const candIdsToKeep = party.candidates.map(c => c.id).filter(cid => cid);
          for (const ec of existingCands) {
             if (!candIdsToKeep.includes(ec.id)) {
                await run('DELETE FROM candidates WHERE id = ?', [ec.id]);
             }
          }
        }
        
        if (party.candidates) {
          for (const cand of party.candidates) {
             if (!cand.id || cand.id > 1000000000) {
                // new candidate
                await run('INSERT INTO candidates (election_id, party_id, name, image) VALUES (?, ?, ?, ?)', [id, partyId, cand.name, cand.image || null]);
             } else {
                // existing candidate
                await run('UPDATE candidates SET name = ?, image = ? WHERE id = ?', [cand.name, cand.image || null, cand.id]);
             }
          }
        }
      }
      res.json({ message: 'Full election updated successfully' });
    } catch (dbErr) {
      throw dbErr;
    }
  } catch (err) {
    console.error('Error updating full election:', err);
    res.status(500).json({ error: 'Failed to update full election' });
  }
});

// Start election
app.post('/api/admin/elections/:id/start', async (req, res) => {
  try {
    const { id } = req.params;
    await run('UPDATE elections SET status = ? WHERE id = ?', ['running', id]);
    res.json({ message: 'Election started' });
  } catch (err) {
    console.error('Error starting election:', err);
    res.status(500).json({ error: 'Failed to start election' });
  }
});

// Stop election
app.post('/api/admin/elections/:id/stop', async (req, res) => {
  try {
    const { id } = req.params;
    await run('UPDATE elections SET status = ? WHERE id = ?', ['stopped', id]);
    res.json({ message: 'Election stopped' });
  } catch (err) {
    console.error('Error stopping election:', err);
    res.status(500).json({ error: 'Failed to stop election' });
  }
});

// Publish election results
app.post('/api/admin/elections/:id/publish', async (req, res) => {
  try {
    const { id } = req.params;
    await run('UPDATE elections SET is_published = 1 WHERE id = ?', [id]);
    res.json({ message: 'Election published' });
  } catch (err) {
    console.error('Error publishing election:', err);
    res.status(500).json({ error: 'Failed to publish election' });
  }
});

// Reset/Delete election
app.post('/api/admin/elections/:id/reset', async (req, res) => {
  try {
    const { id } = req.params;
    // Delete all related data (cascade will handle parties, candidates, votes)
    await run('DELETE FROM elections WHERE id = ?', [id]);
    res.json({ message: 'Election deleted' });
  } catch (err) {
    console.error('Error deleting election:', err);
    res.status(500).json({ error: 'Failed to delete election' });
  }
});

// Add party
app.post('/api/admin/parties', async (req, res) => {
  try {
    const { electionId, name, image } = req.body;

    if (!electionId || !name) {
      return res.status(400).json({ error: 'Election ID and party name are required' });
    }

    const result = await run(
      'INSERT INTO parties (election_id, name, image) VALUES (?, ?, ?)',
      [electionId, name, image || null]
    );

    res.status(201).json({ 
      message: 'Party added',
      partyId: result.id 
    });
  } catch (err) {
    console.error('Error adding party:', err);
    res.status(500).json({ error: 'Failed to add party' });
  }
});

// Add candidate
app.post('/api/admin/candidates', async (req, res) => {
  try {
    const { electionId, partyId, name, image } = req.body;

    if (!electionId || !partyId || !name) {
      return res.status(400).json({ error: 'Election ID, party ID, and candidate name are required' });
    }

    const result = await run(
      'INSERT INTO candidates (election_id, party_id, name, image) VALUES (?, ?, ?, ?)',
      [electionId, partyId, name, image || null]
    );

    res.status(201).json({ 
      message: 'Candidate added',
      candidateId: result.id 
    });
  } catch (err) {
    console.error('Error adding candidate:', err);
    res.status(500).json({ error: 'Failed to add candidate' });
  }
});

// Get parties for admin (all elections)
app.get('/api/admin/parties', async (req, res) => {
  try {
    const { electionId } = req.query;
    let parties;
    if (electionId) {
      parties = await all('SELECT * FROM parties WHERE election_id = ? ORDER BY name', [electionId]);
    } else {
      parties = await all('SELECT * FROM parties ORDER BY created_at DESC');
    }
    res.json(parties);
  } catch (err) {
    console.error('Error fetching parties:', err);
    res.status(500).json({ error: 'Failed to fetch parties' });
  }
});

// Get candidates for admin
app.get('/api/admin/candidates', async (req, res) => {
  try {
    const { electionId, partyId } = req.query;
    let candidates;
    if (electionId && partyId) {
      candidates = await all(
        'SELECT * FROM candidates WHERE election_id = ? AND party_id = ? ORDER BY name',
        [electionId, partyId]
      );
    } else if (electionId) {
      candidates = await all(
        'SELECT * FROM candidates WHERE election_id = ? ORDER BY name',
        [electionId]
      );
    } else {
      candidates = await all('SELECT * FROM candidates ORDER BY created_at DESC');
    }
    res.json(candidates);
  } catch (err) {
    console.error('Error fetching candidates:', err);
    res.status(500).json({ error: 'Failed to fetch candidates' });
  }
});

// Update party
app.put('/api/admin/parties/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, image } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Party name is required' });
    }

    await run(
      'UPDATE parties SET name = ?, image = ? WHERE id = ?',
      [name, image || null, id]
    );

    res.json({ message: 'Party updated' });
  } catch (err) {
    console.error('Error updating party:', err);
    res.status(500).json({ error: 'Failed to update party' });
  }
});

// Delete party
app.delete('/api/admin/parties/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await run('DELETE FROM parties WHERE id = ?', [id]);
    res.json({ message: 'Party deleted' });
  } catch (err) {
    console.error('Error deleting party:', err);
    res.status(500).json({ error: 'Failed to delete party' });
  }
});

// Update candidate
app.put('/api/admin/candidates/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, image } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Candidate name is required' });
    }

    await run(
      'UPDATE candidates SET name = ?, image = ? WHERE id = ?',
      [name, image || null, id]
    );

    res.json({ message: 'Candidate updated' });
  } catch (err) {
    console.error('Error updating candidate:', err);
    res.status(500).json({ error: 'Failed to update candidate' });
  }
});

// Delete candidate
app.delete('/api/admin/candidates/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await run('DELETE FROM candidates WHERE id = ?', [id]);
    res.json({ message: 'Candidate deleted' });
  } catch (err) {
    console.error('Error deleting candidate:', err);
    res.status(500).json({ error: 'Failed to delete candidate' });
  }
});

// Export app for serverless or start server locally
if (process.env.NODE_ENV !== 'production' && !process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}
module.exports = app;
