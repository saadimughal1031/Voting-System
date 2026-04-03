// API Base URL
const API_BASE = window.location.origin + '/api';

// Helper function for API calls
async function apiCall(endpoint, options = {}) {
  try {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      },
      ...options
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Request failed');
    }

    return data;
  } catch (error) {
    throw error;
  }
}

// Voter API
const voterAPI = {
  register: async (voterData) => {
    return apiCall('/voters/register', {
      method: 'POST',
      body: JSON.stringify(voterData)
    });
  },

  login: async (cnic) => {
    return apiCall('/voters/login', {
      method: 'POST',
      body: JSON.stringify({ cnic })
    });
  }
};

// Election API
const electionAPI = {
  getActive: async () => {
    return apiCall('/elections/active');
  },

  getAll: async () => {
    return apiCall('/elections');
  },

  getParties: async (electionId) => {
    return apiCall(`/elections/${electionId}/parties`);
  }
};

// Party API
const partyAPI = {
  getCandidates: async (partyId) => {
    return apiCall(`/parties/${partyId}/candidates`);
  }
};

// Vote API
const voteAPI = {
  cast: async (voteData) => {
    return apiCall('/votes/cast', {
      method: 'POST',
      body: JSON.stringify(voteData)
    });
  }
};

// Results API
const resultsAPI = {
  get: async (electionId) => {
    return apiCall(`/results/${electionId}`);
  }
};

// Admin API
const adminAPI = {
  login: async (username, password) => {
    return apiCall('/admin/login', {
      method: 'POST',
      body: JSON.stringify({ username, password })
    });
  },

  createElection: async (electionData) => {
    return apiCall('/admin/elections', {
      method: 'POST',
      body: JSON.stringify(electionData)
    });
  },

  createFullElection: async (electionData) => {
    return apiCall('/admin/elections/full', {
      method: 'POST',
      body: JSON.stringify(electionData)
    });
  },

  updateFullElection: async (electionId, electionData) => {
    return apiCall(`/admin/elections/full/${electionId}`, {
      method: 'PUT',
      body: JSON.stringify(electionData)
    });
  },

  startElection: async (electionId) => {
    return apiCall(`/admin/elections/${electionId}/start`, {
      method: 'POST'
    });
  },

  stopElection: async (electionId) => {
    return apiCall(`/admin/elections/${electionId}/stop`, {
      method: 'POST'
    });
  },

  publishElection: async (electionId) => {
    return apiCall(`/admin/elections/${electionId}/publish`, {
      method: 'POST'
    });
  },

  resetElection: async (electionId) => {
    return apiCall(`/admin/elections/${electionId}/reset`, {
      method: 'POST'
    });
  },

  addParty: async (partyData) => {
    return apiCall('/admin/parties', {
      method: 'POST',
      body: JSON.stringify(partyData)
    });
  },

  addCandidate: async (candidateData) => {
    return apiCall('/admin/candidates', {
      method: 'POST',
      body: JSON.stringify(candidateData)
    });
  },

  getParties: async (electionId = null) => {
    const query = electionId ? `?electionId=${electionId}` : '';
    return apiCall(`/admin/parties${query}`);
  },

  getCandidates: async (electionId = null, partyId = null) => {
    const params = new URLSearchParams();
    if (electionId) params.append('electionId', electionId);
    if (partyId) params.append('partyId', partyId);
    const query = params.toString() ? `?${params.toString()}` : '';
    return apiCall(`/admin/candidates${query}`);
  },

  updateParty: async (partyId, partyData) => {
    return apiCall(`/admin/parties/${partyId}`, {
      method: 'PUT',
      body: JSON.stringify(partyData)
    });
  },

  deleteParty: async (partyId) => {
    return apiCall(`/admin/parties/${partyId}`, {
      method: 'DELETE'
    });
  },

  updateCandidate: async (candidateId, candidateData) => {
    return apiCall(`/admin/candidates/${candidateId}`, {
      method: 'PUT',
      body: JSON.stringify(candidateData)
    });
  },

  deleteCandidate: async (candidateId) => {
    return apiCall(`/admin/candidates/${candidateId}`, {
      method: 'DELETE'
    });
  }
};

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { voterAPI, electionAPI, partyAPI, voteAPI, resultsAPI, adminAPI };
}
