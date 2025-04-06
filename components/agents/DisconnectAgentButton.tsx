import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'react-hot-toast';

interface DisconnectAgentButtonProps {
  agentId: string;
  agentName: string;
  onDisconnected: () => void;
}

export default function DisconnectAgentButton({ 
  agentId, 
  agentName,
  onDisconnected 
}: DisconnectAgentButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedReason, setSelectedReason] = useState('');
  const [customReason, setCustomReason] = useState('');
  const [disconnectReasons, setDisconnectReasons] = useState([
    { value: 'manual', label: 'Manual disconnection by administrator' },
    { value: 'uninstalled', label: 'Agent software uninstalled' },
    { value: 'replaced', label: 'Agent replaced by newer version' },
    { value: 'server_migration', label: 'Server migration' },
    { value: 'decommissioned', label: 'Server decommissioned' },
    { value: 'test_agent', label: 'Test agent no longer needed' },
    { value: 'other', label: 'Other reason' }
  ]);

  // Load disconnect reasons from API
  useState(() => {
    fetch('/api/agents/disconnect')
      .then(res => res.json())
      .then(data => {
        if (data.success && data.reasons) {
          setDisconnectReasons(data.reasons);
        }
      })
      .catch(err => console.error('Error loading disconnect reasons:', err));
  });

  const handleDisconnect = async () => {
    if (!selectedReason) {
      toast.error('Please select a reason for disconnection');
      return;
    }

    setIsLoading(true);

    try {
      const finalReason = selectedReason === 'other' ? customReason : 
        disconnectReasons.find(r => r.value === selectedReason)?.label || selectedReason;

      const response = await fetch('/api/agents/disconnect', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          agentId,
          reason: finalReason
        }),
      });

      const data = await response.json();

      if (response.ok) {
        toast.success('Agent disconnected successfully');
        setIsOpen(false);
        onDisconnected();
      } else {
        toast.error(data.error || 'Failed to disconnect agent');
      }
    } catch (error) {
      toast.error('An error occurred while disconnecting the agent');
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="destructive" size="sm">Disconnect</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Disconnect Agent</DialogTitle>
          <DialogDescription>
            This will disconnect agent "{agentName}" from CertCop. The agent will no longer report data to this server.
          </DialogDescription>
        </DialogHeader>
        
        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label htmlFor="reason">Reason for disconnection</Label>
            <Select
              value={selectedReason}
              onValueChange={setSelectedReason}
            >
              <SelectTrigger id="reason">
                <SelectValue placeholder="Select a reason" />
              </SelectTrigger>
              <SelectContent>
                {disconnectReasons.map(reason => (
                  <SelectItem key={reason.value} value={reason.value}>
                    {reason.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedReason === 'other' && (
            <div className="grid gap-2">
              <Label htmlFor="customReason">Custom reason</Label>
              <Textarea
                id="customReason"
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                placeholder="Enter specific reason for disconnection"
              />
            </div>
          )}
        </div>

        <DialogFooter>
          <Button 
            variant="outline" 
            onClick={() => setIsOpen(false)}
            disabled={isLoading}
          >
            Cancel
          </Button>
          <Button 
            variant="destructive" 
            onClick={handleDisconnect}
            disabled={isLoading || (!selectedReason || (selectedReason === 'other' && !customReason))}
          >
            {isLoading ? 'Disconnecting...' : 'Disconnect Agent'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}