import math
from typing import Dict, Tuple, Optional
from models.diagnostic import RFCalculationInput, RFCalculationResult

# Path Loss Exponents (n) for Indoor Log-Distance Model
ENVIRONMENT_PATH_LOSS_EXPONENTS: Dict[str, float] = {
    "open_office": 2.0,
    "residential": 2.8,
    "commercial": 3.0,
    "dense_office": 3.5,
}

# Base Attenuation values (dB) for common structural barriers at 2.4GHz
BARRIER_BASE_ATTENUATION: Dict[str, float] = {
    "none": 0.0,
    "drywall": 3.0,
    "brick": 10.0,
    "concrete": 15.0,
    "floor_ceiling": 12.0,
    "metal_door": 20.0,
}

class RFModels:
    @staticmethod
    def free_space_path_loss(distance_meters: float, frequency_mhz: float) -> float:
        """
        Free-Space Path Loss equation:
        FSPL(dB) = 20 * log10(distance) + 20 * log10(frequency_mhz) - 27.55
        """
        if distance_meters <= 0 or frequency_mhz <= 0:
            return 0.0
        return round(20 * math.log10(distance_meters) + 20 * math.log10(frequency_mhz) - 27.55, 2)

    @staticmethod
    def get_frequency_multiplier(frequency_mhz: float) -> float:
        """
        Barrier attenuation increases with frequency.
        2.4 GHz -> 1.0x
        5 GHz -> ~1.4x
        6 GHz -> ~1.6x
        """
        if frequency_mhz >= 5925:
            return 1.6
        elif frequency_mhz >= 4900:
            return 1.4
        return 1.0

    @classmethod
    def barrier_attenuation(
        cls,
        barrier_type: str,
        barrier_count: int,
        frequency_mhz: float = 2437.0
    ) -> float:
        """Calculate total barrier attenuation considering type, count, and frequency."""
        base_db = BARRIER_BASE_ATTENUATION.get(barrier_type.lower(), 0.0)
        freq_mult = cls.get_frequency_multiplier(frequency_mhz)
        return round(base_db * barrier_count * freq_mult, 2)

    @classmethod
    def indoor_log_distance_path_loss(
        cls,
        distance_meters: float,
        frequency_mhz: float,
        environment_type: str = "residential",
        barrier_type: str = "none",
        barrier_count: int = 0
    ) -> float:
        """
        Indoor Log-Distance Path Loss Model:
        PL(d) = FSPL(1m) + 10 * n * log10(d) + BarrierLoss
        Where FSPL(1m) = 20*log10(1) + 20*log10(f) - 27.55 = 20*log10(f) - 27.55
        """
        if distance_meters <= 0:
            return 0.0

        n = ENVIRONMENT_PATH_LOSS_EXPONENTS.get(environment_type.lower(), 2.8)
        fspl_1m = 20 * math.log10(frequency_mhz) - 27.55
        distance_loss = 10 * n * math.log10(max(1.0, distance_meters))
        barrier_loss = cls.barrier_attenuation(barrier_type, barrier_count, frequency_mhz)

        return round(fspl_1m + distance_loss + barrier_loss, 2)

    @classmethod
    def estimate_distance(
        cls,
        rssi_dbm: float,
        tx_power_dbm: float = 20.0,
        frequency_mhz: float = 2437.0,
        environment_type: str = "residential",
        barrier_loss_db: float = 0.0
    ) -> float:
        """
        Estimate distance in meters from RSSI, TX power, and path loss model.
        PathLoss = TxPower - RSSI - BarrierLoss
        d = 10 ^ ((PathLoss - FSPL_1m) / (10 * n))
        Returns estimated distance in meters.
        """
        n = ENVIRONMENT_PATH_LOSS_EXPONENTS.get(environment_type.lower(), 2.8)
        fspl_1m = 20 * math.log10(frequency_mhz) - 27.55
        total_path_loss = tx_power_dbm - rssi_dbm - barrier_loss_db
        
        path_loss_without_1m = total_path_loss - fspl_1m
        if path_loss_without_1m <= 0:
            return 0.5  # Very close line-of-sight

        exponent = path_loss_without_1m / (10 * n)
        distance = math.pow(10, exponent)
        return round(min(100.0, max(0.5, distance)), 1)

    @classmethod
    def calculate_rf(cls, input_data: RFCalculationInput) -> RFCalculationResult:
        """Calculate complete RF path loss details."""
        fspl = cls.free_space_path_loss(input_data.distance_meters, input_data.frequency_mhz)
        barrier_loss = cls.barrier_attenuation(
            input_data.barrier_type or "none",
            input_data.barrier_count or 0,
            input_data.frequency_mhz
        )
        indoor_pl = cls.indoor_log_distance_path_loss(
            input_data.distance_meters,
            input_data.frequency_mhz,
            input_data.environment_type or "residential",
            input_data.barrier_type or "none",
            input_data.barrier_count or 0
        )
        
        rx_power = (input_data.tx_power_dbm or 20.0) - indoor_pl
        est_dist = cls.estimate_distance(
            rx_power,
            input_data.tx_power_dbm or 20.0,
            input_data.frequency_mhz,
            input_data.environment_type or "residential",
            barrier_loss
        )

        return RFCalculationResult(
            fspl_db=fspl,
            indoor_path_loss_db=indoor_pl,
            barrier_attenuation_db=barrier_loss,
            total_path_loss_db=indoor_pl,
            received_power_estimate_dbm=round(rx_power, 2),
            estimated_distance_meters=est_dist,
            is_estimate=True
        )

    @classmethod
    def diagnose_rf_issue(
        cls,
        rssi_dbm: float,
        frequency_mhz: float,
        tx_power_dbm: float = 20.0
    ) -> Tuple[str, float, bool]:
        """
        Distinguishes between:
        - Distance-related degradation (high free-space loss)
        - Wall/barrier attenuation (excess loss over expected free-space at estimated distance)
        Returns: (issue_type, estimated_distance, has_heavy_attenuation)
        """
        est_dist_free = cls.estimate_distance(rssi_dbm, tx_power_dbm, frequency_mhz, environment_type="open_office")
        est_dist_indoor = cls.estimate_distance(rssi_dbm, tx_power_dbm, frequency_mhz, environment_type="residential")

        # If RSSI is very low (e.g. <= -75)
        excess_loss = (tx_power_dbm - rssi_dbm) - cls.free_space_path_loss(10.0, frequency_mhz)
        
        has_heavy_attenuation = excess_loss > 25.0
        
        if has_heavy_attenuation:
            return "ATTENUATED_SIGNAL", est_dist_indoor, True
        elif rssi_dbm <= -75:
            return "FAR_DISTANCE", est_dist_indoor, False
        else:
            return "NORMAL", est_dist_indoor, False
