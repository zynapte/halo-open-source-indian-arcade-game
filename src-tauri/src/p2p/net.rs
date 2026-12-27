use serde::Serialize;
use std::net::IpAddr;

/// One usable address of this device, with the interface it belongs to.
#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
pub struct LocalAddr {
    pub iface: String,
    pub ip: String,
}

/// Private IPv4 ranges: the only addresses worth sharing on a local network.
fn is_lan(ip: &IpAddr) -> bool {
    match ip {
        IpAddr::V4(v4) => v4.is_private() && !v4.is_loopback() && !v4.is_link_local(),
        IpAddr::V6(_) => false,
    }
}

/// Every private IPv4 address on this device (Wi-Fi, hotspot, ethernet).
pub fn local_addrs() -> Vec<LocalAddr> {
    local_ip_address::list_afinet_netifas()
        .map(|list| {
            list.into_iter()
                .filter(|(_, ip)| is_lan(ip))
                .map(|(iface, ip)| LocalAddr {
                    iface,
                    ip: ip.to_string(),
                })
                .collect()
        })
        .unwrap_or_default()
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::net::{Ipv4Addr, Ipv6Addr};

    #[test]
    fn keeps_only_private_ipv4() {
        assert!(is_lan(&IpAddr::V4(Ipv4Addr::new(192, 168, 1, 8))));
        assert!(is_lan(&IpAddr::V4(Ipv4Addr::new(10, 0, 0, 2))));
        assert!(!is_lan(&IpAddr::V4(Ipv4Addr::new(8, 8, 8, 8))));
        assert!(!is_lan(&IpAddr::V4(Ipv4Addr::LOCALHOST)));
        assert!(!is_lan(&IpAddr::V4(Ipv4Addr::new(169, 254, 1, 1))));
        assert!(!is_lan(&IpAddr::V6(Ipv6Addr::LOCALHOST)));
    }
}
